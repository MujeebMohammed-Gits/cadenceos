// @cadence-os/mcp-observability — OpenTelemetry tracing stub
export class Tracer {
  private enabled: boolean;

  constructor(enabled = true) {
    this.enabled = enabled;
  }

  startSpan(name: string, attributes: Record<string, unknown> = {}) {
    if (!this.enabled) {
      return { end: () => {}, setAttribute: () => {} };
    }
    return {
      end: () => {},
      setAttribute: (key: string, value: unknown) => {},
    };
  }
}
