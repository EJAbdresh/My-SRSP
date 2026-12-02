export type AppPage = 'home' | 'admin' | 'docs';

export type AdminModuleId =
  | 'connection'
  | 'users'
  | 'privileges'
  | 'roles'
  | 'resources'
  | 'variables'
  | 'utilities';

export interface MySqlConnectionInput {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface SafeConnectionInfo {
  host: string;
  port: number;
  user: string;
  database: string;
  version: string;
  connectedAt: string;
}

export interface PublicServerStatus {
  envConfigured: boolean;
  connected: boolean;
  version: string | null;
  hostLabel: string | null;
  userCount: number | null;
  databaseCount: number | null;
  activeConnections: number | null;
  uptimeSeconds: number | null;
  requiresPasscodeClaim: boolean;
  errorMessage: string | null;
}

export interface ServerSummary {
  version: string;
  userCount: number | null;
  databaseCount: number;
  activeConnections: number;
  uptimeSeconds: number;
}

export interface MySqlUser {
  user: string;
  host: string;
  plugin: string;
  accountLocked: boolean;
  passwordExpired: boolean;
  maxQueriesPerHour: number;
  maxUpdatesPerHour: number;
  maxConnectionsPerHour: number;
  maxUserConnections: number;
}

export interface RoleSummary {
  roleName: string;
  roleHost: string;
  assignedUsers: Array<{
    user: string;
    host: string;
    withAdminOption: boolean;
  }>;
}

export interface SystemVariable {
  name: string;
  value: string;
  scope: 'GLOBAL' | 'SESSION';
}

export type UtilityId =
  | 'mysql'
  | 'mysqladmin'
  | 'mysqlcheck'
  | 'mysqldump'
  | 'mysqlshow'
  | 'perror';

export interface UtilityExecutionResult {
  utility: UtilityId;
  commandPreview: string;
  executionMode: 'cli' | 'protocol' | 'dictionary';
  durationMs: number;
  output: string;
  error?: string;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}
