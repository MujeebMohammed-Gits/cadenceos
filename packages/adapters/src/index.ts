// @cadence-os/mcp-adapters — public API
export { MockSandboxProvider } from "./mock-sandbox";
export { ConnectorRegistry } from "./connector-framework";
export {
  AdapterError,
  BaseAdapter,
  CircuitBreaker,
  type AdapterAuth,
  type AdapterConfig,
  type CredentialProvider,
  type CredentialSet,
  type Fetch,
  type HitlGuard,
  type MutatingResult,
  type AuditLoggerPort,
} from "./adapter-base";
export type { HitlGuard as HitlGuardFromCore } from "@cadence-os/mcp-core";
export { JiraAdapter, type JiraConfig, JiraProjectSchema, JiraIssueSchema, JiraCreatedIssueSchema } from "./jira";
export {
  AzureDevOpsAdapter,
  type AzureDevOpsConfig,
  AzureDevOpsProjectSchema,
  AzureDevOpsWorkItemSchema,
} from "./azure-devops";
export {
  GitHubAdapter,
  type GitHubConfig,
  GitHubIssueSchema,
  GitHubPullRequestSchema,
  GitHubDeploymentSchema,
  GitHubProjectV2Schema,
} from "./github";
export {
  AsanaAdapter,
  type AsanaConfig,
  AsanaUserSchema,
  AsanaProjectSchema,
  AsanaTaskSchema,
} from "./asana";
