// @cadence-os/mcp-core — Graph Algorithms & Critical-Chain Intelligence
//
// Zero-dependency, deterministic graph primitives:
//   - PageRank / Eigenvector Centrality for blast-radius scoring
//   - Tarjan's Strongly Connected Components for circular dependency detection
//   - Betweenness Centrality for bottleneck identification
//   - Critical Chain Buffer Sizing for WBS bottleneck identification
//
// All functions are pure and deterministic.

// ---------------------------------------------------------------------------
// PageRank
// ---------------------------------------------------------------------------

export type GraphEdge = { from: string; to: string; weight?: number };

/**
 * Iterative PageRank with damping factor.
 * Returns a map from node id to PageRank score (sums to 1).
 */
export function pagerank(
  nodes: string[],
  edges: GraphEdge[],
  damping = 0.85,
  iterations = 100,
): Record<string, number> {
  const n = nodes.length;
  if (n === 0) {
    return {};
  }

  // Build adjacency (outgoing) and inbound link counts.
  const outCount: Record<string, number> = {};
  const inbound: Record<string, string[]> = {};
  for (const node of nodes) {
    outCount[node] = 0;
    inbound[node] = [];
  }
  for (const edge of edges) {
    if (outCount[edge.from] !== undefined) {
      outCount[edge.from] += edge.weight ?? 1;
    }
    if (inbound[edge.to] !== undefined) {
      inbound[edge.to].push(edge.from);
    }
  }

  // Initialize ranks uniformly.
  const rank: Record<string, number> = {};
  for (const node of nodes) {
    rank[node] = 1 / n;
  }

  const baseProb = (1 - damping) / n;

  for (let iter = 0; iter < iterations; iter++) {
    const newRank: Record<string, number> = {};
    for (const node of nodes) {
      let rankSum = 0;
      for (const source of inbound[node] ?? []) {
        const out = outCount[source] ?? 0;
        if (out > 0) {
          rankSum += rank[source] / out;
        }
      }
      newRank[node] = baseProb + damping * rankSum;
    }
    // Normalize to keep sum = 1.
    const sum = Object.values(newRank).reduce((a, b) => a + b, 0) || 1;
    for (const node of nodes) {
      rank[node] = newRank[node] / sum;
    }
  }

  return rank;
}

// ---------------------------------------------------------------------------
// Tarjan's Strongly Connected Components
// ---------------------------------------------------------------------------

/**
 * Tarjan's SCC algorithm. Returns a list of SCCs, each as an array of node ids.
 */
export function tarjanSCC(nodes: string[], edges: GraphEdge[]): string[][] {
  const n = nodes.length;
  if (n === 0) {
    return [];
  }

  // Build adjacency list.
  const adj: Record<string, string[]> = {};
  for (const node of nodes) {
    adj[node] = [];
  }
  for (const edge of edges) {
    if (adj[edge.from] !== undefined) {
      adj[edge.from].push(edge.to);
    }
  }

  let index = 0;
  const stack: string[] = [];
  const onStack: Record<string, boolean> = {};
  const indices: Record<string, number> = {};
  const lowlinks: Record<string, number> = {};
  const sccs: string[][] = [];

  function strongconnect(v: string): void {
    indices[v] = index;
    lowlinks[v] = index;
    index++;
    stack.push(v);
    onStack[v] = true;

    for (const w of adj[v] ?? []) {
      if (!(w in indices)) {
        strongconnect(w);
        lowlinks[v] = Math.min(lowlinks[v], lowlinks[w]);
      } else if (onStack[w]) {
        lowlinks[v] = Math.min(lowlinks[v], indices[w]);
      }
    }

    if (lowlinks[v] === indices[v]) {
      const scc: string[] = [];
      let w: string;
      do {
        w = stack.pop()!;
        onStack[w] = false;
        scc.push(w);
      } while (w !== v);
      sccs.push(scc);
    }
  }

  for (const node of nodes) {
    if (!(node in indices)) {
      strongconnect(node);
    }
  }

  return sccs;
}

// ---------------------------------------------------------------------------
// Betweenness Centrality (Brandes' algorithm, unweighted)
// ---------------------------------------------------------------------------

/**
 * Betweenness centrality for each node.
 * For unweighted graphs, uses BFS-based Brandes algorithm.
 */
export function betweennessCentrality(
  nodes: string[],
  edges: GraphEdge[],
): Record<string, number> {
  const n = nodes.length;
  if (n === 0) {
    return {};
  }

  // Build adjacency list.
  const adj: Record<string, string[]> = {};
  for (const node of nodes) {
    adj[node] = [];
  }
  for (const edge of edges) {
    if (adj[edge.from] !== undefined && adj[edge.to] !== undefined) {
      adj[edge.from].push(edge.to);
      adj[edge.to].push(edge.from); // treat as undirected for betweenness
    }
  }

  const betweenness: Record<string, number> = {};
  for (const node of nodes) {
    betweenness[node] = 0;
  }

  for (const s of nodes) {
    // BFS from s.
    const stack: string[] = [];
    const pred: Record<string, string[]> = {};
    const sigma: Record<string, number> = {};
    const dist: Record<string, number> = {};

    for (const v of nodes) {
      pred[v] = [];
      sigma[v] = 0;
      dist[v] = -1;
    }

    sigma[s] = 1;
    dist[s] = 0;
    const queue: string[] = [s];

    while (queue.length > 0) {
      const v = queue.shift()!;
      stack.push(v);
      for (const w of adj[v] ?? []) {
        // Path discovery.
        if (dist[w] < 0) {
          queue.push(w);
          dist[w] = dist[v] + 1;
        }
        // Path counting.
        if (dist[w] === dist[v] + 1) {
          sigma[w] += sigma[v];
          pred[w].push(v);
        }
      }
    }

    // Accumulation.
    const delta: Record<string, number> = {};
    for (const v of nodes) {
      delta[v] = 0;
    }

    while (stack.length > 0) {
      const w = stack.pop()!;
      for (const v of pred[w] ?? []) {
        delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
      }
      if (w !== s) {
        betweenness[w] += delta[w];
      }
    }
  }

  // Normalize by (n-1)(n-2)/2 for undirected graphs.
  const norm = n > 2 ? ((n - 1) * (n - 2)) / 2 : 1;
  for (const node of nodes) {
    betweenness[node] /= norm;
  }

  return betweenness;
}

// ---------------------------------------------------------------------------
// Critical Chain Buffer Sizing
// ---------------------------------------------------------------------------

export interface CPMTask {
  id: string;
  duration: number;
  dependencies: string[];
}

export interface CriticalChainResult {
  criticalPath: string[];
  bufferDays: number;
}

/**
 * Critical path method (forward/backward pass) with buffer sizing.
 * Buffer = bufferPct * critical path duration.
 */
export function criticalChainBuffer(
  tasks: CPMTask[],
  bufferPct: number,
): CriticalChainResult {
  if (tasks.length === 0) {
    return { criticalPath: [], bufferDays: 0 };
  }

  const taskMap: Map<string, CPMTask> = new Map();
  for (const t of tasks) {
    taskMap.set(t.id, t);
  }

  // Forward pass: compute ES (earliest start) and EF (earliest finish).
  const es: Map<string, number> = new Map();
  const ef: Map<string, number> = new Map();

  // Topological order via Kahn's algorithm.
  const inDegree: Map<string, number> = new Map();
  const dependents: Map<string, string[]> = new Map();
  for (const t of tasks) {
    inDegree.set(t.id, t.dependencies.length);
    dependents.set(t.id, []);
  }
  for (const t of tasks) {
    for (const dep of t.dependencies) {
      if (dependents.has(dep)) {
        dependents.get(dep)!.push(t.id);
      }
    }
  }

  const ready: string[] = [];
  for (const [id, deg] of inDegree) {
    if (deg === 0) {
      ready.push(id);
    }
  }

  const topoOrder: string[] = [];
  while (ready.length > 0) {
    const v = ready.shift()!;
    topoOrder.push(v);
    for (const dep of dependents.get(v) ?? []) {
      const newDeg = inDegree.get(dep)! - 1;
      inDegree.set(dep, newDeg);
      if (newDeg === 0) {
        ready.push(dep);
      }
    }
  }

  // If there's a cycle, topoOrder won't include all tasks. Handle gracefully.
  const ordered = topoOrder.length === tasks.length ? topoOrder : tasks.map((t) => t.id);

  for (const id of ordered) {
    const t = taskMap.get(id)!;
    let maxEF = 0;
    for (const dep of t.dependencies) {
      const depEF = ef.get(dep) ?? 0;
      if (depEF > maxEF) {
        maxEF = depEF;
      }
    }
    es.set(id, maxEF);
    ef.set(id, maxEF + t.duration);
  }

  // Find the task with the latest EF (end of critical path).
  let maxEF = -1;
  let endTask = "";
  for (const [id, finish] of ef) {
    if (finish > maxEF) {
      maxEF = finish;
      endTask = id;
    }
  }

  // Backward pass: compute LS and LF.
  const lf: Map<string, number> = new Map();
  const ls: Map<string, number> = new Map();

  // Initialize LF for end task.
  lf.set(endTask, maxEF);

  // Reverse topological order.
  for (let i = ordered.length - 1; i >= 0; i--) {
    const id = ordered[i];
    const t = taskMap.get(id)!;
    const taskLF = lf.get(id);
    if (taskLF === undefined) {
      // Task not reached from end task (shouldn't happen in connected graph).
      lf.set(id, ef.get(id) ?? 0);
    }
    const taskLS = lf.get(id)! - t.duration;
    ls.set(id, taskLS);

    // Propagate LF to dependencies.
    for (const dep of t.dependencies) {
      const depLF = lf.get(dep);
      const candidateLF = ls.get(id)!;
      if (depLF === undefined || candidateLF < depLF) {
        lf.set(dep, candidateLF);
      }
    }
  }

  // Critical path: tasks where ES == LS (zero float).
  const criticalPath: string[] = [];
  for (const id of ordered) {
    const taskES = es.get(id) ?? 0;
    const taskLS = ls.get(id) ?? taskES;
    if (taskES === taskLS) {
      criticalPath.push(id);
    }
  }

  // Order critical path by ES.
  criticalPath.sort((a, b) => (es.get(a) ?? 0) - (es.get(b) ?? 0));

  // Critical path duration.
  const cpDuration = criticalPath.reduce((sum, id) => sum + (taskMap.get(id)!.duration), 0);

  // Buffer = bufferPct% of critical path duration.
  const bufferDays = Math.max(0, cpDuration * (bufferPct / 100));

  return { criticalPath, bufferDays };
}
