// @cadence-os/mcp-observability — Prometheus metrics registry stub
export class MetricsRegistry {
  private counters: Map<string, number> = new Map();

  inc(name: string, value = 1, labels: Record<string, string> = {}) {
    const key = this.key(name, labels);
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }

  get(name: string, labels: Record<string, string> = {}): number {
    return this.counters.get(this.key(name, labels)) ?? 0;
  }

  private key(name: string, labels: Record<string, string>): string {
    const labelStr = Object.entries(labels)
      .map(([k, v]) => `${k}="${v}"`)
      .join(",");
    return labelStr ? `${name}{${labelStr}}` : name;
  }

  toPrometheusText(): string {
    const lines: string[] = [];
    for (const [key, value] of this.counters) {
      lines.push(`${key} ${value}`);
    }
    return lines.join("\n");
  }
}
