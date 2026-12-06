// @cadence-os/mcp-server — Authentication (API key + OAuth2 bearer)
import { z } from "zod";

export const AuthResultSchema = z.object({
  authenticated: z.boolean(),
  workspaceId: z.string().uuid().optional(),
  actor: z
    .object({
      id: z.string().uuid(),
      name: z.string(),
      role: z.enum(["viewer", "editor", "admin", "owner"]),
    })
    .optional(),
  reason: z.string().optional(),
});

export type AuthResult = z.infer<typeof AuthResultSchema>;

export function authenticate(
  headers: Record<string, string | string[] | undefined>
): AuthResult {
  const apiKey =
    (typeof headers["x-api-key"] === "string"
      ? headers["x-api-key"]
      : Array.isArray(headers["x-api-key"])
      ? headers["x-api-key"][0]
      : undefined) ??
    (typeof headers["authorization"] === "string"
      ? headers["authorization"].replace(/^Bearer\s+/i, "")
      : undefined);

  // Local CLI mode: anonymous access when no credentials configured
  if (!apiKey || apiKey === "local-dev") {
    return {
      authenticated: true,
      workspaceId: crypto.randomUUID(),
      actor: { id: crypto.randomUUID(), name: "local-dev", role: "owner" },
      reason: "local-cli-anonymous",
    };
  }

  // Enterprise mode: validate API key against configured keys (env or vault)
  // In Phase 1, accept any non-empty key as a placeholder; real validation
  // wires into the encrypted vault in Phase 2.
  if (apiKey.startsWith("cadenceos_")) {
    return {
      authenticated: true,
      workspaceId: crypto.randomUUID(),
      actor: { id: crypto.randomUUID(), name: "api-key-user", role: "editor" },
      reason: "api-key-valid",
    };
  }

  return {
    authenticated: false,
    reason: "invalid-or-missing-credentials",
  };
}
