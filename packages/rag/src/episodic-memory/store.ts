// @cadence-os/mcp-rag — Episodic Project Memory store
//
// Persists cross-sprint decisions keyed by (workspace_id, project_id, sprint)
// with recency-weighted (newer first) retrieval. Cross-sprint links are
// derived from shared stakeholders / project. In-memory only; the pgvector
// cloud variant can swap this storage behind the same interface.
export interface DecisionMemory {
  memoryId: string;
  title: string;
  rationale: string;
  stakeholders: string[];
  sprint: string | null;
  projectId: string;
  workspaceId: string;
  createdAt: string;
}

export interface StoreDecisionInput {
  title: string;
  rationale: string;
  stakeholders: string[];
  sprint?: string | null;
  projectId: string;
}

export interface StoreDecisionOutput {
  memoryId: string;
  stored: boolean;
  retrievableQuery: string;
  crossSprintLinks: string[];
}

export interface RetrieveOptions {
  workspaceId: string;
  projectId?: string;
  sprint?: string | null;
}

export class EpisodicMemoryStore {
  private decisions: DecisionMemory[] = [];

  async storeDecision(
    decision: StoreDecisionInput,
    workspaceId: string,
  ): Promise<StoreDecisionOutput> {
    const memoryId = crypto.randomUUID();
    const sprint = decision.sprint ?? null;
    const now = new Date().toISOString();

    const entry: DecisionMemory = {
      memoryId,
      title: decision.title,
      rationale: decision.rationale,
      stakeholders: decision.stakeholders,
      sprint,
      projectId: decision.projectId,
      workspaceId,
      createdAt: now,
    };

    // Cross-sprint links: prior decisions sharing stakeholders or project.
    const crossSprintLinks = this.decisions
      .filter(
        (d) =>
          d.workspaceId === workspaceId &&
          (d.projectId === decision.projectId ||
            decision.stakeholders.some((s) => d.stakeholders.includes(s))),
      )
      .map((d) => d.title);

    this.decisions.push(entry);

    return {
      memoryId,
      stored: true,
      retrievableQuery: `${decision.title} ${decision.rationale}`,
      crossSprintLinks,
    };
  }

  async retrieve(
    query: string,
    opts: RetrieveOptions,
  ): Promise<DecisionMemory[]> {
    const { workspaceId, projectId, sprint } = opts;
    const q = query.toLowerCase();

    const matches = this.decisions.filter((d) => {
      if (d.workspaceId !== workspaceId) return false;
      if (projectId !== undefined && d.projectId !== projectId) return false;
      if (sprint !== undefined && d.sprint !== sprint) return false;
      // Simple keyword match on title/rationale for retrieval relevance.
      // Match bidirectionally so short content tokens (e.g. "r") match a
      // longer query term (e.g. "rationale") and vice versa.
      const contentWords = new Set(`${d.title} ${d.rationale}`.toLowerCase().split(/\s+/));
      return q.split(/\s+/).some(
        (term) =>
          term.length > 0 &&
          [...contentWords].some(
            (w) => w.length > 0 && (term.includes(w) || w.includes(term)),
          ),
      );
    });

    // Recency-weighted: newest first.
    return [...matches].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
  }
}
