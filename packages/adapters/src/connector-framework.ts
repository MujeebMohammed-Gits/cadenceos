// @cadence-os/mcp-adapters — Universal Custom Connector Framework (declarative YAML/JSON REST/GraphQL/Webhook adapter)
import { z } from "zod";

export const ConnectorSpecSchema = z.object({
  name: z.string(),
  type: z.enum(["rest", "graphql", "webhook"]),
  baseUrl: z.string().url().optional(),
  auth: z
    .object({
      type: z.enum(["none", "api-key", "bearer", "basic"]),
      headerName: z.string().optional(),
      headerValue: z.string().optional(),
    })
    .optional(),
  endpoints: z.array(
    z.object({
      id: z.string(),
      method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
      path: z.string(),
      requestSchema: z.record(z.string(), z.unknown()).optional(),
      responseSchema: z.record(z.string(), z.unknown()).optional(),
    })
  ),
});

export type ConnectorSpec = z.infer<typeof ConnectorSpecSchema>;

export class ConnectorRegistry {
  private specs: Map<string, ConnectorSpec> = new Map();

  register(spec: ConnectorSpec): void {
    ConnectorSpecSchema.parse(spec);
    this.specs.set(spec.name, spec);
  }

  unregister(name: string): boolean {
    return this.specs.delete(name);
  }

  get(name: string): ConnectorSpec | null {
    return this.specs.get(name) ?? null;
  }

  list(): ConnectorSpec[] {
    return Array.from(this.specs.values());
  }

  resolveEndpoint(specName: string, endpointId: string) {
    const spec = this.specs.get(specName);
    if (!spec) throw new Error(`Connector not found: ${specName}`);
    const endpoint = spec.endpoints.find((e) => e.id === endpointId);
    if (!endpoint) throw new Error(`Endpoint not found: ${endpointId}`);
    return { spec, endpoint };
  }
}
