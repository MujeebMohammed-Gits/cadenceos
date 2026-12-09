// @cadence-os/mcp-adapters — public API
export { MockSandboxProvider } from "./mock-sandbox.js";
export {
  ConnectorRegistry,
  HttpCustomConnectorClient,
  specAuthToAdapterAuth,
  type ConnectorSpec,
  ConnectorSpecSchema,
} from "./connector-framework.js";
export {
  createAdaptersFromEnv,
  listActiveConnectors,
  type TrackerConnectorInfo,
  type CreateAdaptersFromEnvOpts,
} from "./factory.js";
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
  type WorkTrackerPort,
  type TrackerQueryInput,
  type TrackerQueryResult,
  type TrackerSyncInput,
  type TrackerSyncResult,
  type TrackerCommentInput,
  type TrackerCommentResult,
} from "./adapter-base.js";
export type { HitlGuard as HitlGuardFromCore } from "@cadence-os/mcp-core";
export { JiraAdapter, type JiraConfig, JiraProjectSchema, JiraIssueSchema, JiraCreatedIssueSchema } from "./jira.js";
export {
  AzureDevOpsAdapter,
  type AzureDevOpsConfig,
  AzureDevOpsProjectSchema,
  AzureDevOpsWorkItemSchema,
} from "./azure-devops.js";
export {
  GitHubAdapter,
  type GitHubConfig,
  GitHubIssueSchema,
  GitHubPullRequestSchema,
  GitHubDeploymentSchema,
  GitHubProjectV2Schema,
} from "./github.js";
export {
  AsanaAdapter,
  type AsanaConfig,
  AsanaUserSchema,
  AsanaProjectSchema,
  AsanaTaskSchema,
} from "./asana.js";
