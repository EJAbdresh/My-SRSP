import type {
  MySqlConnectionInput,
  MySqlUser,
  PublicServerStatus,
  RoleSummary,
  SafeConnectionInfo,
  ServerSummary,
  SystemVariable,
  UtilityExecutionResult,
  UtilityId,
} from '../types/mysql';

// Session Bearer token is held exclusively in module memory (never localStorage/sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Сервер қатесі (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  getPublicStatus(): Promise<PublicServerStatus> {
    return request<PublicServerStatus>('/api/mysql/status');
  },

  testConnection(
    config: MySqlConnectionInput
  ): Promise<{ ok: boolean; version?: string; latencyMs: number; message?: string; error?: string }> {
    return request('/api/mysql/test', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },

  connect(
    config: MySqlConnectionInput
  ): Promise<{ token: string; connectionInfo: SafeConnectionInfo }> {
    return request('/api/mysql/connect', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  },

  loginWithEnv(
    passcode: string
  ): Promise<{ token: string; connectionInfo: SafeConnectionInfo }> {
    return request('/api/mysql/auth/env-login', {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
  },

  disconnect(): Promise<{ ok: boolean }> {
    return request('/api/mysql/disconnect', { method: 'POST' });
  },

  getSummary(): Promise<{ connectionInfo: SafeConnectionInfo; summary: ServerSummary }> {
    return request('/api/mysql/summary');
  },

  listDatabases(): Promise<{ databases: string[] }> {
    return request('/api/mysql/databases');
  },

  listTables(database: string): Promise<{ tables: string[] }> {
    return request(`/api/mysql/tables?database=${encodeURIComponent(database)}`);
  },

  listColumns(database: string, table: string): Promise<{ columns: string[] }> {
    return request(
      `/api/mysql/columns?database=${encodeURIComponent(database)}&table=${encodeURIComponent(table)}`
    );
  },

  listUsers(): Promise<{ users: MySqlUser[] }> {
    return request('/api/mysql/users');
  },

  createUser(payload: {
    username: string;
    host: string;
    password: string;
    plugin?: string;
    accountLocked?: boolean;
  }): Promise<{ message: string }> {
    return request('/api/mysql/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateUser(payload: {
    username: string;
    host: string;
    newPassword?: string;
    plugin?: string;
    accountLocked?: boolean;
  }): Promise<{ message: string }> {
    return request('/api/mysql/users', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  deleteUser(username: string, host: string): Promise<{ message: string }> {
    return request('/api/mysql/users', {
      method: 'DELETE',
      body: JSON.stringify({ username, host }),
    });
  },

  getGrants(username: string, host: string): Promise<{ grants: string[] }> {
    return request(
      `/api/mysql/grants?username=${encodeURIComponent(username)}&host=${encodeURIComponent(host)}`
    );
  },

  managePrivilege(payload: {
    operation: 'GRANT' | 'REVOKE';
    username: string;
    host: string;
    scope: 'GLOBAL' | 'DATABASE' | 'TABLE' | 'COLUMN';
    database?: string;
    table?: string;
    columns?: string[];
    privileges: string[];
    withGrantOption?: boolean;
  }): Promise<{ message: string }> {
    return request('/api/mysql/privileges', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listRoles(): Promise<{ supported: boolean; roles: RoleSummary[]; note?: string }> {
    return request('/api/mysql/roles');
  },

  createRole(roleName: string, host = '%'): Promise<{ message: string }> {
    return request('/api/mysql/roles', {
      method: 'POST',
      body: JSON.stringify({ roleName, host }),
    });
  },

  dropRole(roleName: string, host = '%'): Promise<{ message: string }> {
    return request('/api/mysql/roles', {
      method: 'DELETE',
      body: JSON.stringify({ roleName, host }),
    });
  },

  assignOrRevokeRole(payload: {
    operation: 'GRANT' | 'REVOKE';
    roleName: string;
    roleHost: string;
    username: string;
    userHost: string;
    withAdminOption?: boolean;
  }): Promise<{ message: string }> {
    return request('/api/mysql/roles/assign', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  setDefaultRole(payload: {
    username: string;
    userHost: string;
    mode: 'ALL' | 'NONE' | 'SPECIFIC';
    roleName?: string;
    roleHost?: string;
  }): Promise<{ message: string }> {
    return request('/api/mysql/roles/default', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateResourceLimits(payload: {
    username: string;
    host: string;
    maxQueriesPerHour: number;
    maxUpdatesPerHour: number;
    maxConnectionsPerHour: number;
    maxUserConnections: number;
  }): Promise<{ message: string }> {
    return request('/api/mysql/resources', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  listVariables(scope: 'GLOBAL' | 'SESSION'): Promise<{ variables: SystemVariable[] }> {
    return request(`/api/mysql/variables?scope=${scope}`);
  },

  updateVariable(payload: {
    scope: 'GLOBAL' | 'SESSION';
    name: string;
    value: string;
  }): Promise<{ message: string }> {
    return request('/api/mysql/variables', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  runUtility(payload: {
    utility: UtilityId;
    action?: string;
    database?: string;
    table?: string;
    query?: string;
    errorCode?: number;
  }): Promise<UtilityExecutionResult> {
    return request('/api/mysql/utilities/run', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
