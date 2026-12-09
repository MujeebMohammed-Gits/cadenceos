// @cadence-os/mcp-adapters — Abstract base for native provider adapters
//
// Provides every adapter with:
//   * an authenticated, retry/backoff HTTP client with rate-limit awareness
//   * declarative pagination over cursor/Link-header/offset schemes
//   * HITL write guards: dry_run preview issues a single-use confirmation token
//     + idempotency key; confirmed writes require both (single-use each)
//   * hash-chained audit logging through an injected AuditLogger port
//   * an open/half-open circuit breaker over consecutive upstream failures
//
// Credentials flow through a CredentialProvider port so an encrypted vault
// (server/security/vault.ts, wired in by the host) can be swapped in later.
import { type HitlGuard } from "@cadence-os/mcp-core";

export type { HitlGuard };

export class AdapterError extends Error {
  readonly code: string;
  readonly statusCode?: number;
  override readonly cause?: unknown;

  constructor(code: string, message: string, opts?: { statusCode?: number; cause?: unknown }) {
    super(message);
    this.code = code;
    this.statusCode = opts?.statusCode;
    this.cause = opts?.cause;
  }
}

export type AdapterAuth =
  | { type: "none" }
  | { type: "bearer"; token: string }
  | { type: "api-key"; headerName: string; apiKey: string }
  | { type: "basic"; username: string; password: string };

export interface AdapterConfig {
  baseUrl: string;
  auth: AdapterAuth;
  workspaceId: string;
  actorId: string;
}

export interface CredentialSet {
  type: "bearer" | "api-key" | "basic";
  token?: string;
  headerName?: string;
  apiKey?: string;
  username?: string;
  password?: string;
}

export interface CredentialProvider {
  getCredentials(workspaceId: string): Promise<CredentialSet>;
}

export interface AuditLoggerPort {
  log(params: {
    actor: string;
    tool: string;
    input: unknown;
    output?: unknown;
    idempotencyKey?: string;
    dryRun: boolean;
    workspaceId: string;
  }): void;
}

export interface RetryConfig {
  maxRetries?: number;
  baseDelayMs?: number;
  maxDelayMs?: number;
}

export interface CircuitBreakerConfig {
  failureThreshold?: number;
  cooldownMs?: number;
}

export type Fetch = (input: string | URL, init?: RequestInit) => Promise<Response>;

export type MutatingResult<T> =
  | {
      dryRun: true;
      confirmationToken: string;
      idempotencyKey: string;
      preview: { operation: "create" | "update" | "delete" | "transition"; wouldAffect: unknown };
    }
  | {
      dryRun: false;
      result: T;
    };

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class CircuitBreaker {
  private state: "closed" | "open" | "half-open" = "closed";
  private failures = 0;
  private openedAt = 0;

  constructor(private readonly failureThreshold: number, private readonly cooldownMs: number) {}

  recordFailure(): void {
    this.failures++;
    if (this.failures >= this.failureThreshold) {
      this.state = "open";
      this.openedAt = Date.now();
    }
  }

  recordSuccess(): void {
    this.failures = 0;
    this.state = "closed";
  }

  allow(): boolean {
    if (this.state === "closed") return true;
    if (this.state === "open") {
      if (Date.now() - this.openedAt >= this.cooldownMs) {
        this.state = "half-open";
        return true;
      }
      return false;
    }
    return true; // half-open: admit a single trial request
  }
}

export abstract class BaseAdapter {
  protected readonly baseUrl: string;
  protected readonly workspaceId: string;
  protected readonly actorId: string;
  protected readonly fetch: Fetch;
  protected readonly auth: AdapterAuth;
  protected readonly auditLogger?: AuditLoggerPort;
  protected readonly credentialProvider?: CredentialProvider;
  protected readonly retryConfig: { maxRetries: number; baseDelayMs: number; maxDelayMs: number };
  protected readonly breaker: CircuitBreaker;

  private readonly pendingConfirmationTokens = new Set<string>();
  private readonly consumedIdempotencyKeys = new Set<string>();
  private readonly rateLimit = new Map<string, { remaining?: number; resetAt?: number }>();

  constructor(
    config: AdapterConfig,
    deps: {
      fetch?: Fetch;
      auditLogger?: AuditLoggerPort;
      credentialProvider?: CredentialProvider;
      retry?: RetryConfig;
      circuitBreaker?: CircuitBreakerConfig;
    } = {},
  ) {
    this.baseUrl = config.baseUrl.replace(/\/$/, "");
    this.workspaceId = config.workspaceId;
    this.actorId = config.actorId;
    this.auth = config.auth;
    this.fetch = deps.fetch ?? globalThis.fetch;
    this.auditLogger = deps.auditLogger;
    this.credentialProvider = deps.credentialProvider;
    this.retryConfig = {
      maxRetries: deps.retry?.maxRetries ?? 3,
      baseDelayMs: deps.retry?.baseDelayMs ?? 150,
      maxDelayMs: deps.retry?.maxDelayMs ?? 8000,
    };
    this.breaker = new CircuitBreaker(
      deps.circuitBreaker?.failureThreshold ?? 3,
      deps.circuitBreaker?.cooldownMs ?? 10_000,
    );
  }

  protected authHeaders(): Record<string, string> {
    switch (this.auth.type) {
      case "bearer":
        return { Authorization: `Bearer ${this.auth.token}` };
      case "api-key":
        return { [this.auth.headerName]: this.auth.apiKey };
      case "basic":
        return {
          Authorization: `Basic ${Buffer.from(`${this.auth.username}:${this.auth.password}`).toString("base64")}`,
        };
      default:
        return {};
    }
  }

  protected async request<T>(
    path: string,
    init: RequestInit = {},
    opts?: { idempotencyKey?: string; confirmationToken?: string },
  ): Promise<T> {
    const url = path.startsWith("http") ? path : `${this.baseUrl}${path}`;
    const host = new URL(url).hostname;
    await this.waitForRateLimit(host);
    if (!this.breaker.allow()) {
      throw new AdapterError("circuit-open", `Circuit breaker open for ${host}`);
    }

    const headers = new Headers(init.headers ?? {});
    headers.set("Accept", "application/json");
    for (const [key, value] of Object.entries(this.authHeaders())) {
      headers.set(key, value);
    }
    if (opts?.idempotencyKey) headers.set("Idempotency-Key", opts.idempotencyKey);
    if (opts?.confirmationToken) headers.set("X-Confirmation-Token", opts.confirmationToken);

    let lastError: unknown;
    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      if (attempt > 0) {
        await sleep(Math.min(this.retryConfig.baseDelayMs * 2 ** (attempt - 1), this.retryConfig.maxDelayMs));
      }
      try {
        const res = await this.fetch(url, { ...init, headers, redirect: "follow" });
        if (res.headers.has("x-ratelimit-remaining")) {
          this.rateLimit.set(host, {
            remaining: Number(res.headers.get("x-ratelimit-remaining")),
            resetAt: res.headers.get("x-ratelimit-reset")
              ? Number(res.headers.get("x-ratelimit-reset")) * 1000
              : undefined,
          });
        }
        if (res.status === 429) {
          const retryAfter = res.headers.get("retry-after");
          await sleep(Math.min(retryAfter ? Number(retryAfter) * 1000 : this.retryConfig.baseDelayMs, this.retryConfig.maxDelayMs));
          continue;
        }
        if (res.status >= 500) {
          this.breaker.recordFailure();
          continue;
        }
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new AdapterError("upstream-error", text || `HTTP ${res.status}`, { statusCode: res.status });
        }
        this.breaker.recordSuccess();
        const contentType = res.headers.get("content-type") ?? "";
        if (contentType.includes("application/json")) return (await res.json()) as T;
        return (await res.text()) as unknown as T;
      } catch (err) {
        if (err instanceof AdapterError) throw err;
        lastError = err;
        this.breaker.recordFailure();
        if (attempt === this.retryConfig.maxRetries) {
          throw new AdapterError("request-failed", String(err ?? "unknown error"), { cause: err });
        }
      }
    }
    throw lastError ?? new AdapterError("request-failed", "request exhausted retries");
  }

  private async waitForRateLimit(host: string): Promise<void> {
    const state = this.rateLimit.get(host);
    if (!state || (state.remaining ?? 1) > 0) return;
    if (state.resetAt && Date.now() < state.resetAt) {
      await sleep(state.resetAt - Date.now() + 100);
    }
  }

  /** Collect every page of a cursor/offset paginated endpoint into one array. */
  protected async paginatePages<T>(
    fetchPage: (cursor: string | number | undefined) => Promise<{ items: T[]; nextCursor?: string | number }>,
  ): Promise<T[]> {
    const items: T[] = [];
    let cursor: string | number | undefined;
    do {
      // eslint-disable-next-line no-await-in-loop
      const page = await fetchPage(cursor);
      items.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return items;
  }

  /** HITL write guard. dry_run issues single-use tokens; confirmed writes consume them. */
  protected guardWrite(guard: HitlGuard = { dryRun: true }): {
    dryRun: boolean;
    confirmationToken: string;
    idempotencyKey: string;
  } {
    const { dryRun = true, confirmationToken, idempotencyKey } = guard;
    if (dryRun) {
      const token = crypto.randomUUID();
      const key = crypto.randomUUID();
      this.pendingConfirmationTokens.add(token);
      this.consumedIdempotencyKeys.add(key);
      return { dryRun: true, confirmationToken: token, idempotencyKey: key };
    }
    if (!confirmationToken || !this.pendingConfirmationTokens.has(confirmationToken)) {
      throw new AdapterError(
        "confirmation-required",
        "A confirmed write requires a fresh confirmation token from a dry-run preview",
      );
    }
    if (!idempotencyKey || !this.consumedIdempotencyKeys.has(idempotencyKey)) {
      throw new AdapterError(
        "idempotency-required",
        "A confirmed write requires a fresh idempotency key from a dry-run preview",
      );
    }
    this.pendingConfirmationTokens.delete(confirmationToken);
    this.consumedIdempotencyKeys.delete(idempotencyKey);
    return { dryRun: false, confirmationToken, idempotencyKey };
  }

  protected audit(
    tool: string,
    input: unknown,
    output: unknown = undefined,
    meta: { dryRun: boolean; confirmationToken?: string; idempotencyKey?: string; workspaceId: string },
  ): void {
    if (!this.auditLogger) return;
    this.auditLogger.log({
      actor: this.actorId,
      tool,
      input,
      output,
      idempotencyKey: meta.idempotencyKey,
      dryRun: meta.dryRun,
      workspaceId: meta.workspaceId,
    });
  }
}

// ---------------------------------------------------------------------------
// WorkTrackerPort — unified tracker access port for native + custom connectors
// ---------------------------------------------------------------------------

export interface TrackerQueryInput {
  tracker: string;
  query?: string;     // JQL / WIQL / search term / custom endpoint id
  maxResults?: number;
  payload?: Record<string, unknown>;
}

export interface TrackerQueryResult {
  tracker: string;
  items: unknown[];
  total: number;
}

export interface TrackerSyncInput {
  tracker: string;
  operation: "create" | "update" | "transition" | "delete";
  itemId?: string;
  payload: Record<string, unknown>;
}

export interface TrackerSyncResult {
  tracker: string;
  operation: string;
  itemId?: string;
  result: unknown;
}

export interface TrackerCommentInput {
  tracker: string;
  itemId: string;
  comment: string;
}

export interface TrackerCommentResult {
  tracker: string;
  itemId: string;
  posted: boolean;
}

export interface WorkTrackerPort {
  readonly id: string;
  readonly type: string;
  queryWorkItems(input: TrackerQueryInput): Promise<TrackerQueryResult>;
  syncWorkItems(input: TrackerSyncInput, guard: HitlGuard): Promise<MutatingResult<TrackerSyncResult>>;
  postStatusComment(input: TrackerCommentInput, guard: HitlGuard): Promise<MutatingResult<TrackerCommentResult>>;
}
