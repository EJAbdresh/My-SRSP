import type { Pool } from 'mysql2/promise';

export interface MySqlConnectionConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database?: string;
}

export interface SafeConnectionInfo {
  host: string;
  port: number;
  user: string;
  database: string;
  version: string;
  connectedAt: string;
}

export interface AdminSession {
  token: string;
  pool: Pool;
  config: MySqlConnectionConfig;
  info: SafeConnectionInfo;
  lastActivity: number;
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

export interface MySqlUserRow {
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

export interface SystemVariableRow {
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

export interface UtilityExecutionPayload {
  utility: UtilityId;
  action?: string;
  database?: string;
  table?: string;
  query?: string;
  errorCode?: number;
}

export interface UtilityExecutionResponse {
  utility: UtilityId;
  commandPreview: string;
  executionMode: 'cli' | 'protocol' | 'dictionary';
  durationMs: number;
  output: string;
  error?: string;
}
