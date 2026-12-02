import net from 'node:net';
import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import type {
  MySqlConnectionConfig,
  MySqlUserRow,
  PublicServerStatus,
  RoleSummary,
  SystemVariableRow,
} from '../types/mysql';
import {
  createPoolAndVerify,
  getEnvMySqlConfig,
  isEnvMySqlConfigured,
  needsPasscodeClaim,
} from './authService';

const ALLOWED_PRIVILEGES = new Set([
  'ALL',
  'ALL PRIVILEGES',
  'SELECT',
  'INSERT',
  'UPDATE',
  'DELETE',
  'CREATE',
  'DROP',
  'RELOAD',
  'SHUTDOWN',
  'PROCESS',
  'FILE',
  'REFERENCES',
  'INDEX',
  'ALTER',
  'SHOW DATABASES',
  'SUPER',
  'CREATE TEMPORARY TABLES',
  'LOCK TABLES',
  'EXECUTE',
  'REPLICATION SLAVE',
  'REPLICATION CLIENT',
  'CREATE VIEW',
  'SHOW VIEW',
  'CREATE ROUTINE',
  'ALTER ROUTINE',
  'CREATE USER',
  'EVENT',
  'TRIGGER',
  'CREATE TABLESPACE',
  'USAGE',
  'CREATE ROLE',
  'DROP ROLE',
]);

const ALLOWED_AUTH_PLUGINS = new Set([
  'caching_sha2_password',
  'mysql_native_password',
  'sha256_password',
]);

export function validateConnectionInput(raw: unknown): MySqlConnectionConfig {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Қосылым параметрлері дұрыс емес.');
  }
  const input = raw as Record<string, unknown>;
  const host = typeof input.host === 'string' ? input.host.trim() : '';
  const user = typeof input.user === 'string' ? input.user.trim() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const database = typeof input.database === 'string' ? input.database.trim() : '';
  const rawPort = typeof input.port === 'number' ? input.port : Number.parseInt(String(input.port ?? '3306'), 10);

  if (!host || host.length > 253 || /[\s\u0000-\u001F]/.test(host)) {
    throw new Error('Хост атауы жарамсыз.');
  }

  // Block cloud metadata SSRF addresses
  const lowered = host.toLowerCase();
  if (
    lowered === '169.254.169.254' ||
    lowered === 'metadata.google.internal' ||
    lowered.startsWith('169.254.')
  ) {
    throw new Error('Бұл желілік мекенжайға қосылуға тыйым салынған.');
  }

  if (!net.isIP(host) && !/^[a-zA-Z0-9.-]+$/.test(host)) {
    throw new Error('Хост форматы жарамсыз.');
  }

  if (!Number.isInteger(rawPort) || rawPort < 1 || rawPort > 65535) {
    throw new Error('Порт 1 мен 65535 аралығында бүтін сан болуы тиіс.');
  }

  if (!user || user.length > 80 || /[\u0000-\u001F]/.test(user)) {
    throw new Error('Пайдаланушы аты бос болмауы тиіс.');
  }

  if (database && (database.length > 64 || /[`\u0000-\u001F]/.test(database))) {
    throw new Error('Деректер базасының атауы жарамсыз.');
  }

  return {
    host,
    port: rawPort,
    user,
    password,
    database: database || undefined,
  };
}

export function assertValidIdentifier(name: string, label: string): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 64 || /[`\u0000-\u001F\\/]/.test(trimmed)) {
    throw new Error(`${label} жарамсыз.`);
  }
  return trimmed;
}

export function assertValidAccountName(name: string, label = 'Пайдаланушы аты'): string {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 32 || /['"`\u0000-\u001F]/.test(trimmed)) {
    throw new Error(`${label} жарамсыз (1–32 таңба, тырнақшасыз).`);
  }
  return trimmed;
}

export function assertValidHostPattern(host: string): string {
  const trimmed = host.trim();
  if (!trimmed || trimmed.length > 255 || !/^[a-zA-Z0-9._:%-]+$/.test(trimmed)) {
    throw new Error('Хост үлгісі жарамсыз (мысалы: %, localhost, 127.0.0.1).');
  }
  return trimmed;
}

export function assertValidPrivileges(privileges: string[]): string[] {
  if (!Array.isArray(privileges) || privileges.length === 0) {
    throw new Error('Кемінде бір артықшылық таңдалуы тиіс.');
  }
  const normalized = privileges.map((p) => String(p).trim().toUpperCase());
  for (const priv of normalized) {
    if (!ALLOWED_PRIVILEGES.has(priv)) {
      throw new Error(`Белгісіз немесе рұқсат етілмеген артықшылық: ${priv}`);
    }
  }
  return normalized;
}

export async function getPublicStatus(): Promise<PublicServerStatus> {
  const envConfig = getEnvMySqlConfig();
  if (!envConfig) {
    return {
      envConfigured: false,
      connected: false,
      version: null,
      hostLabel: null,
      userCount: null,
      databaseCount: null,
      activeConnections: null,
      uptimeSeconds: null,
      requiresPasscodeClaim: false,
      errorMessage: null,
    };
  }

  let pool: Pool | null = null;
  try {
    const res = await createPoolAndVerify(envConfig);
    pool = res.pool;
    const summary = await getServerSummary(pool);
    return {
      envConfigured: true,
      connected: true,
      version: summary.version,
      hostLabel: `${envConfig.host}:${envConfig.port}`,
      userCount: summary.userCount,
      databaseCount: summary.databaseCount,
      activeConnections: summary.activeConnections,
      uptimeSeconds: summary.uptimeSeconds,
      requiresPasscodeClaim: needsPasscodeClaim(),
      errorMessage: null,
    };
  } catch (err) {
    return {
      envConfigured: true,
      connected: false,
      version: null,
      hostLabel: `${envConfig.host}:${envConfig.port}`,
      userCount: null,
      databaseCount: null,
      activeConnections: null,
      uptimeSeconds: null,
      requiresPasscodeClaim: needsPasscodeClaim(),
      errorMessage: formatMySqlErrorKazakh(err),
    };
  } finally {
    if (pool) {
      await pool.end().catch(() => undefined);
    }
  }
}

export async function getServerSummary(pool: Pool) {
  const [[versionRow]] = await pool.query<RowDataPacket[]>('SELECT VERSION() AS version');
  const [statusRows] = await pool.query<RowDataPacket[]>(
    "SHOW GLOBAL STATUS WHERE Variable_name IN ('Threads_connected', 'Uptime')"
  );
  const [dbRows] = await pool.query<RowDataPacket[]>('SHOW DATABASES');

  let userCount: number | null = null;
  try {
    const [[userCountRow]] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM mysql.user'
    );
    userCount = Number(userCountRow?.cnt ?? 0);
  } catch {
    userCount = null;
  }

  let activeConnections = 0;
  let uptimeSeconds = 0;
  for (const row of statusRows) {
    if (row.Variable_name === 'Threads_connected') {
      activeConnections = Number(row.Value ?? 0);
    } else if (row.Variable_name === 'Uptime') {
      uptimeSeconds = Number(row.Value ?? 0);
    }
  }

  return {
    version: String(versionRow?.version ?? 'MySQL'),
    userCount,
    databaseCount: dbRows.length,
    activeConnections,
    uptimeSeconds,
  };
}

export async function listUsers(pool: Pool): Promise<MySqlUserRow[]> {
  // Check whether account_locked exists (MySQL 5.7.6+ / 8.0+)
  const [cols] = await pool.query<RowDataPacket[]>(
    "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = 'mysql' AND TABLE_NAME = 'user'"
  );
  const colSet = new Set(cols.map((c) => String(c.COLUMN_NAME).toLowerCase()));
  const hasLocked = colSet.has('account_locked');
  const hasExpired = colSet.has('password_expired');
  const hasPlugin = colSet.has('plugin');

  const selectSql = `
    SELECT
      User AS user,
      Host AS host,
      ${hasPlugin ? 'plugin' : "'' AS plugin"},
      ${hasLocked ? 'account_locked' : "'N' AS account_locked"},
      ${hasExpired ? 'password_expired' : "'N' AS password_expired"},
      max_questions,
      max_updates,
      max_connections,
      max_user_connections
    FROM mysql.user
    ORDER BY User ASC, Host ASC
  `;

  const [rows] = await pool.query<RowDataPacket[]>(selectSql);
  return rows.map((row) => ({
    user: String(row.user ?? ''),
    host: String(row.host ?? ''),
    plugin: String(row.plugin ?? ''),
    accountLocked: String(row.account_locked ?? 'N').toUpperCase() === 'Y',
    passwordExpired: String(row.password_expired ?? 'N').toUpperCase() === 'Y',
    maxQueriesPerHour: Number(row.max_questions ?? 0),
    maxUpdatesPerHour: Number(row.max_updates ?? 0),
    maxConnectionsPerHour: Number(row.max_connections ?? 0),
    maxUserConnections: Number(row.max_user_connections ?? 0),
  }));
}

export async function createUser(
  pool: Pool,
  payload: {
    username: string;
    host: string;
    password: string;
    plugin?: string;
    accountLocked?: boolean;
  }
): Promise<void> {
  const user = assertValidAccountName(payload.username);
  const host = assertValidHostPattern(payload.host || '%');
  if (typeof payload.password !== 'string' || payload.password.length === 0) {
    throw new Error('Құпиясөз бос болмауы тиіс.');
  }

  const plugin = payload.plugin?.trim();
  let sql = `CREATE USER ${mysql.escape(user)}@${mysql.escape(host)}`;
  if (plugin && ALLOWED_AUTH_PLUGINS.has(plugin)) {
    sql += ` IDENTIFIED WITH ${plugin} BY ${mysql.escape(payload.password)}`;
  } else {
    sql += ` IDENTIFIED BY ${mysql.escape(payload.password)}`;
  }
  if (payload.accountLocked) {
    sql += ' ACCOUNT LOCK';
  }

  await pool.query(sql);
}

export async function updateUser(
  pool: Pool,
  payload: {
    username: string;
    host: string;
    newPassword?: string;
    plugin?: string;
    accountLocked?: boolean;
  }
): Promise<void> {
  const user = assertValidAccountName(payload.username);
  const host = assertValidHostPattern(payload.host);

  const clauses: string[] = [];
  if (payload.newPassword && payload.newPassword.length > 0) {
    if (payload.plugin && ALLOWED_AUTH_PLUGINS.has(payload.plugin)) {
      clauses.push(`IDENTIFIED WITH ${payload.plugin} BY ${mysql.escape(payload.newPassword)}`);
    } else {
      clauses.push(`IDENTIFIED BY ${mysql.escape(payload.newPassword)}`);
    }
  }
  if (typeof payload.accountLocked === 'boolean') {
    clauses.push(payload.accountLocked ? 'ACCOUNT LOCK' : 'ACCOUNT UNLOCK');
  }

  if (clauses.length === 0) {
    throw new Error('Өзгерту үшін кемінде бір параметр көрсетіңіз.');
  }

  const sql = `ALTER USER ${mysql.escape(user)}@${mysql.escape(host)} ${clauses.join(' ')}`;
  await pool.query(sql);
}

export async function deleteUser(pool: Pool, username: string, host: string): Promise<void> {
  const user = assertValidAccountName(username);
  const validHost = assertValidHostPattern(host);
  const sql = `DROP USER ${mysql.escape(user)}@${mysql.escape(validHost)}`;
  await pool.query(sql);
}

export async function getUserGrants(
  pool: Pool,
  username: string,
  host: string
): Promise<string[]> {
  const user = assertValidAccountName(username, 'Тіркелгі атауы');
  const validHost = assertValidHostPattern(host);
  const sql = `SHOW GRANTS FOR ${mysql.escape(user)}@${mysql.escape(validHost)}`;
  const [rows] = await pool.query<RowDataPacket[]>(sql);
  return rows.map((row) => String(Object.values(row)[0] ?? ''));
}

export async function managePrivilege(
  pool: Pool,
  payload: {
    operation: 'GRANT' | 'REVOKE';
    username: string;
    host: string;
    scope: 'GLOBAL' | 'DATABASE' | 'TABLE' | 'COLUMN';
    database?: string;
    table?: string;
    columns?: string[];
    privileges: string[];
    withGrantOption?: boolean;
  }
): Promise<void> {
  const user = assertValidAccountName(payload.username);
  const validHost = assertValidHostPattern(payload.host);
  const privileges = assertValidPrivileges(payload.privileges);

  let privSpec = privileges.join(', ');
  if (payload.scope === 'COLUMN') {
    if (!Array.isArray(payload.columns) || payload.columns.length === 0) {
      throw new Error('Баған деңгейі үшін кемінде бір баған таңдаңыз.');
    }
    const escapedCols = payload.columns
      .map((c) => mysql.escapeId(assertValidIdentifier(c, 'Баған атауы')))
      .join(', ');
    privSpec = privileges.map((p) => `${p} (${escapedCols})`).join(', ');
  }

  let target = '*.*';
  if (payload.scope === 'DATABASE') {
    const db = assertValidIdentifier(payload.database || '', 'Деректер базасы');
    target = `${mysql.escapeId(db)}.*`;
  } else if (payload.scope === 'TABLE' || payload.scope === 'COLUMN') {
    const db = assertValidIdentifier(payload.database || '', 'Деректер базасы');
    const tbl = assertValidIdentifier(payload.table || '', 'Кесте атауы');
    target = `${mysql.escapeId(db)}.${mysql.escapeId(tbl)}`;
  }

  const account = `${mysql.escape(user)}@${mysql.escape(validHost)}`;
  let sql = '';

  if (payload.operation === 'GRANT') {
    sql = `GRANT ${privSpec} ON ${target} TO ${account}`;
    if (payload.withGrantOption) {
      sql += ' WITH GRANT OPTION';
    }
  } else {
    sql = `REVOKE ${privSpec} ON ${target} FROM ${account}`;
  }

  await pool.query(sql);
}

export async function listDatabases(pool: Pool): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>('SHOW DATABASES');
  return rows.map((r) => String(Object.values(r)[0] ?? ''));
}

export async function listTables(pool: Pool, database: string): Promise<string[]> {
  const db = assertValidIdentifier(database, 'Деректер базасы');
  const [rows] = await pool.query<RowDataPacket[]>(`SHOW TABLES FROM ${mysql.escapeId(db)}`);
  return rows.map((r) => String(Object.values(r)[0] ?? ''));
}

export async function listColumns(
  pool: Pool,
  database: string,
  table: string
): Promise<string[]> {
  const db = assertValidIdentifier(database, 'Деректер базасы');
  const tbl = assertValidIdentifier(table, 'Кесте атауы');
  const [rows] = await pool.query<RowDataPacket[]>(
    `SHOW COLUMNS FROM ${mysql.escapeId(tbl)} FROM ${mysql.escapeId(db)}`
  );
  return rows.map((r) => String(r.Field ?? ''));
}

export async function listRoles(pool: Pool): Promise<{ supported: boolean; roles: RoleSummary[]; note?: string }> {
  // Check if mysql.role_edges exists (MySQL 8.0+)
  const [tables] = await pool.query<RowDataPacket[]>(
    "SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'mysql' AND TABLE_NAME = 'role_edges'"
  );
  if (tables.length === 0) {
    return {
      supported: false,
      roles: [],
      note: 'Бұл MySQL серверінің нұсқасы рөлдер жүйесін (mysql.role_edges, MySQL 8.0+) қолдамайды.',
    };
  }

  // Roles in MySQL 8.0 are accounts in mysql.user with empty plugin or referenced in role_edges
  const [userRows] = await pool.query<RowDataPacket[]>(
    `SELECT User AS user, Host AS host
     FROM mysql.user
     WHERE account_locked = 'Y' AND authentication_string = ''
     ORDER BY User ASC`
  );

  const [edgeRows] = await pool.query<RowDataPacket[]>(
    `SELECT FROM_USER, FROM_HOST, TO_USER, TO_HOST, WITH_ADMIN_OPTION
     FROM mysql.role_edges
     ORDER BY FROM_USER ASC, TO_USER ASC`
  );

  const roleMap = new Map<string, RoleSummary>();
  for (const u of userRows) {
    const key = `${String(u.user)}@${String(u.host)}`;
    roleMap.set(key, {
      roleName: String(u.user),
      roleHost: String(u.host),
      assignedUsers: [],
    });
  }

  for (const e of edgeRows) {
    const key = `${String(e.FROM_USER)}@${String(e.FROM_HOST)}`;
    if (!roleMap.has(key)) {
      roleMap.set(key, {
        roleName: String(e.FROM_USER),
        roleHost: String(e.FROM_HOST),
        assignedUsers: [],
      });
    }
    roleMap.get(key)!.assignedUsers.push({
      user: String(e.TO_USER),
      host: String(e.TO_HOST),
      withAdminOption: String(e.WITH_ADMIN_OPTION ?? 'N').toUpperCase() === 'Y',
    });
  }

  return {
    supported: true,
    roles: Array.from(roleMap.values()),
  };
}

export async function createRole(pool: Pool, roleName: string, host = '%'): Promise<void> {
  const validRole = assertValidAccountName(roleName, 'Рөл атауы');
  const validHost = assertValidHostPattern(host);
  await pool.query(`CREATE ROLE ${mysql.escape(validRole)}@${mysql.escape(validHost)}`);
}

export async function dropRole(pool: Pool, roleName: string, host = '%'): Promise<void> {
  const validRole = assertValidAccountName(roleName, 'Рөл атауы');
  const validHost = assertValidHostPattern(host);
  await pool.query(`DROP ROLE ${mysql.escape(validRole)}@${mysql.escape(validHost)}`);
}

export async function assignOrRevokeRole(
  pool: Pool,
  payload: {
    operation: 'GRANT' | 'REVOKE';
    roleName: string;
    roleHost: string;
    username: string;
    userHost: string;
    withAdminOption?: boolean;
  }
): Promise<void> {
  const role = assertValidAccountName(payload.roleName, 'Рөл атауы');
  const rHost = assertValidHostPattern(payload.roleHost || '%');
  const user = assertValidAccountName(payload.username, 'Пайдаланушы аты');
  const uHost = assertValidHostPattern(payload.userHost || '%');

  const roleRef = `${mysql.escape(role)}@${mysql.escape(rHost)}`;
  const userRef = `${mysql.escape(user)}@${mysql.escape(uHost)}`;

  if (payload.operation === 'GRANT') {
    const suffix = payload.withAdminOption ? ' WITH ADMIN OPTION' : '';
    await pool.query(`GRANT ${roleRef} TO ${userRef}${suffix}`);
  } else {
    await pool.query(`REVOKE ${roleRef} FROM ${userRef}`);
  }
}

export async function setDefaultRole(
  pool: Pool,
  payload: {
    username: string;
    userHost: string;
    mode: 'ALL' | 'NONE' | 'SPECIFIC';
    roleName?: string;
    roleHost?: string;
  }
): Promise<void> {
  const user = assertValidAccountName(payload.username, 'Пайдаланушы аты');
  const uHost = assertValidHostPattern(payload.userHost || '%');
  const userRef = `${mysql.escape(user)}@${mysql.escape(uHost)}`;

  if (payload.mode === 'ALL') {
    await pool.query(`SET DEFAULT ROLE ALL TO ${userRef}`);
  } else if (payload.mode === 'NONE') {
    await pool.query(`SET DEFAULT ROLE NONE TO ${userRef}`);
  } else {
    const role = assertValidAccountName(payload.roleName || '', 'Рөл атауы');
    const rHost = assertValidHostPattern(payload.roleHost || '%');
    await pool.query(
      `SET DEFAULT ROLE ${mysql.escape(role)}@${mysql.escape(rHost)} TO ${userRef}`
    );
  }
}

export async function updateResourceLimits(
  pool: Pool,
  payload: {
    username: string;
    host: string;
    maxQueriesPerHour: number;
    maxUpdatesPerHour: number;
    maxConnectionsPerHour: number;
    maxUserConnections: number;
  }
): Promise<void> {
  const user = assertValidAccountName(payload.username);
  const validHost = assertValidHostPattern(payload.host);

  const limits = [
    { key: 'MAX_QUERIES_PER_HOUR', val: payload.maxQueriesPerHour },
    { key: 'MAX_UPDATES_PER_HOUR', val: payload.maxUpdatesPerHour },
    { key: 'MAX_CONNECTIONS_PER_HOUR', val: payload.maxConnectionsPerHour },
    { key: 'MAX_USER_CONNECTIONS', val: payload.maxUserConnections },
  ];

  for (const item of limits) {
    if (!Number.isInteger(item.val) || item.val < 0 || item.val > 100000000) {
      throw new Error(`${item.key} мәні 0 немесе оң бүтін сан болуы тиіс.`);
    }
  }

  const withClause = limits.map((l) => `${l.key} ${l.val}`).join(' ');
  await pool.query(
    `ALTER USER ${mysql.escape(user)}@${mysql.escape(validHost)} WITH ${withClause}`
  );
}

export async function listVariables(
  pool: Pool,
  scope: 'GLOBAL' | 'SESSION'
): Promise<SystemVariableRow[]> {
  const sql = scope === 'GLOBAL' ? 'SHOW GLOBAL VARIABLES' : 'SHOW SESSION VARIABLES';
  const [rows] = await pool.query<RowDataPacket[]>(sql);
  return rows.map((row) => ({
    name: String(row.Variable_name ?? ''),
    value: String(row.Value ?? ''),
    scope,
  }));
}

export async function updateVariable(
  pool: Pool,
  payload: { scope: 'GLOBAL' | 'SESSION'; name: string; value: string }
): Promise<void> {
  const varName = payload.name.trim();
  if (!/^[a-zA-Z0-9_]+$/.test(varName)) {
    throw new Error('Айнымалы атауы жарамсыз.');
  }

  // Verify the variable actually exists on the server before setting
  const [existing] = await pool.query<RowDataPacket[]>(
    payload.scope === 'GLOBAL'
      ? 'SHOW GLOBAL VARIABLES LIKE ?'
      : 'SHOW SESSION VARIABLES LIKE ?',
    [varName]
  );
  if (existing.length === 0) {
    throw new Error(`«${varName}» жүйелік айнымалысы табылмады.`);
  }

  const rawVal = payload.value.trim();
  const isNumeric = /^-?\d+(\.\d+)?$/.test(rawVal);
  const isBooleanWord = /^(ON|OFF|TRUE|FALSE|DEFAULT)$/i.test(rawVal);

  const scopeKeyword = payload.scope === 'GLOBAL' ? 'GLOBAL' : 'SESSION';
  const formattedValue =
    isNumeric || isBooleanWord ? rawVal.toUpperCase() : mysql.escape(payload.value);

  await pool.query(`SET ${scopeKeyword} ${mysql.escapeId(varName)} = ${formattedValue}`);
}

export function formatMySqlErrorKazakh(err: unknown): string {
  const e = err as { code?: string; errno?: number; message?: string; sqlMessage?: string };
  const code = e?.code || '';
  const msg = e?.sqlMessage || e?.message || 'Белгісіз деректер базасы қатесі.';

  switch (code) {
    case 'ECONNREFUSED':
      return `MySQL серверіне қосылу мүмкін болмады (ECONNREFUSED). Сервер іске қосылғанын және хост/порт дұрыстығын тексеріңіз.`;
    case 'ETIMEDOUT':
      return `MySQL серверінен жауап күту уақыты аяқталды (ETIMEDOUT). Желі мен брандмауэр баптауларын тексеріңіз.`;
    case 'ENOTFOUND':
      return `Көрсетілген MySQL хосты табылмады (ENOTFOUND). Хост атауын тексеріңіз.`;
    case 'ER_ACCESS_DENIED_ERROR':
      return `Кіруге рұқсат жоқ (ER_ACCESS_DENIED_ERROR). Пайдаланушы аты немесе құпиясөз қате.`;
    case 'ER_BAD_DB_ERROR':
      return `Көрсетілген деректер базасы табылмады (ER_BAD_DB_ERROR).`;
    case 'ER_SPECIFIC_ACCESS_DENIED_ERROR':
      return `Бұл операцияны орындау үшін жеткілікті артықшылық жоқ (ER_SPECIFIC_ACCESS_DENIED_ERROR).`;
    case 'ER_CANNOT_USER':
      return `Пайдаланушы операциясы сәтсіз аяқталды: ${msg}`;
    case 'ER_READ_ONLY_OPTION':
      return `Бұл жүйелік айнымалы тек оқуға арналған (read-only) және динамикалық түрде өзгертілмейді.`;
    default:
      return code ? `[${code}] ${msg}` : msg;
  }
}
