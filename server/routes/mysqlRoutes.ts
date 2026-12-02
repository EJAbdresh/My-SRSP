import { Router } from 'express';
import {
  claimInitialPasscode,
  createAdminSession,
  createPoolAndVerify,
  destroySession,
  getEnvMySqlConfig,
  isEnvMySqlConfigured,
  needsPasscodeClaim,
  requireAuthSession,
  verifyAdminPasscode,
  type AuthenticatedRequest,
} from '../services/authService';
import {
  assignOrRevokeRole,
  createRole,
  createUser,
  deleteUser,
  dropRole,
  formatMySqlErrorKazakh,
  getPublicStatus,
  getServerSummary,
  getUserGrants,
  listColumns,
  listDatabases,
  listRoles,
  listTables,
  listUsers,
  listVariables,
  managePrivilege,
  setDefaultRole,
  updateResourceLimits,
  updateUser,
  updateVariable,
  validateConnectionInput,
} from '../services/mysqlService';
import { executeUtility } from '../services/utilityService';
import type { UtilityExecutionPayload } from '../types/mysql';

export const mysqlRouter = Router();

// Public non-sensitive server status summary for homepage preview
mysqlRouter.get('/status', async (_req, res) => {
  try {
    const status = await getPublicStatus();
    res.json(status);
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Test custom MySQL connection parameters without creating a session
mysqlRouter.post('/test', async (req, res) => {
  const startedAt = Date.now();
  try {
    const config = validateConnectionInput(req.body);
    const { pool, version } = await createPoolAndVerify(config);
    await pool.end().catch(() => undefined);
    res.json({
      ok: true,
      version,
      latencyMs: Date.now() - startedAt,
      message: `Қосылым сәтті тексерілді (${version}).`,
    });
  } catch (err) {
    res.status(400).json({
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: formatMySqlErrorKazakh(err),
    });
  }
});

// Authenticate & establish server-side MySQL pool session using explicit credentials
mysqlRouter.post('/connect', async (req, res) => {
  try {
    const config = validateConnectionInput(req.body);
    const session = await createAdminSession(config);
    res.json({
      token: session.token,
      connectionInfo: session.info,
    });
  } catch (err) {
    res.status(400).json({
      error: formatMySqlErrorKazakh(err),
    });
  }
});

// Sign in using server .env MySQL config + Admin Passcode (or first-run passcode claim)
mysqlRouter.post('/auth/env-login', async (req, res) => {
  try {
    if (!isEnvMySqlConfigured()) {
      res.status(400).json({
        error: 'Серверлік орта айнымалылары (MYSQL_HOST, MYSQL_USER) бапталмаған.',
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (needsPasscodeClaim()) {
      const claimed = claimInitialPasscode(passcode);
      if (!claimed) {
        res.status(400).json({
          error: 'Бастапқы әкімші құпиякоды кемінде 6 таңбадан тұруы тиіс.',
        });
        return;
      }
    } else if (!verifyAdminPasscode(passcode)) {
      res.status(401).json({
        error: 'Әкімші құпиякоды қате.',
      });
      return;
    }

    const envConfig = getEnvMySqlConfig()!;
    const session = await createAdminSession(envConfig);
    res.json({
      token: session.token,
      connectionInfo: session.info,
    });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Close active session
mysqlRouter.post('/disconnect', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.adminSession) {
      await destroySession(req.adminSession.token);
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Authenticated live summary
mysqlRouter.get('/summary', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const summary = await getServerSummary(req.adminSession!.pool);
    res.json({
      connectionInfo: req.adminSession!.info,
      summary,
    });
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Discovery: databases, tables, columns
mysqlRouter.get('/databases', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const databases = await listDatabases(req.adminSession!.pool);
    res.json({ databases });
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.get('/tables', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const database = String(req.query.database ?? '');
    const tables = await listTables(req.adminSession!.pool, database);
    res.json({ tables });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.get('/columns', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const database = String(req.query.database ?? '');
    const table = String(req.query.table ?? '');
    const columns = await listColumns(req.adminSession!.pool, database, table);
    res.json({ columns });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module A: Users
mysqlRouter.get('/users', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const users = await listUsers(req.adminSession!.pool);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.post('/users', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await createUser(req.adminSession!.pool, {
      username: String(req.body?.username ?? ''),
      host: String(req.body?.host ?? '%'),
      password: String(req.body?.password ?? ''),
      plugin: typeof req.body?.plugin === 'string' ? req.body.plugin : undefined,
      accountLocked: Boolean(req.body?.accountLocked),
    });
    res.status(201).json({ message: 'Пайдаланушы сәтті құрылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.patch('/users', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await updateUser(req.adminSession!.pool, {
      username: String(req.body?.username ?? ''),
      host: String(req.body?.host ?? ''),
      newPassword: typeof req.body?.newPassword === 'string' ? req.body.newPassword : undefined,
      plugin: typeof req.body?.plugin === 'string' ? req.body.plugin : undefined,
      accountLocked:
        typeof req.body?.accountLocked === 'boolean' ? req.body.accountLocked : undefined,
    });
    res.json({ message: 'Пайдаланушы деректері жаңартылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.delete('/users', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await deleteUser(
      req.adminSession!.pool,
      String(req.body?.username ?? ''),
      String(req.body?.host ?? '')
    );
    res.json({ message: 'Пайдаланушы жойылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module B: Privileges
mysqlRouter.get('/grants', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const username = String(req.query.username ?? '');
    const host = String(req.query.host ?? '%');
    const grants = await getUserGrants(req.adminSession!.pool, username, host);
    res.json({ grants });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.post('/privileges', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const op = req.body?.operation === 'REVOKE' ? 'REVOKE' : 'GRANT';
    const scope = ['GLOBAL', 'DATABASE', 'TABLE', 'COLUMN'].includes(req.body?.scope)
      ? req.body.scope
      : 'GLOBAL';
    await managePrivilege(req.adminSession!.pool, {
      operation: op,
      username: String(req.body?.username ?? ''),
      host: String(req.body?.host ?? '%'),
      scope,
      database: typeof req.body?.database === 'string' ? req.body.database : undefined,
      table: typeof req.body?.table === 'string' ? req.body.table : undefined,
      columns: Array.isArray(req.body?.columns) ? req.body.columns.map(String) : undefined,
      privileges: Array.isArray(req.body?.privileges) ? req.body.privileges.map(String) : [],
      withGrantOption: Boolean(req.body?.withGrantOption),
    });
    res.json({
      message:
        op === 'GRANT'
          ? 'Артықшылықтар сәтті берілді.'
          : 'Артықшылықтар сәтті қайтарып алынды.',
    });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module C: Roles
mysqlRouter.get('/roles', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await listRoles(req.adminSession!.pool);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.post('/roles', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await createRole(
      req.adminSession!.pool,
      String(req.body?.roleName ?? ''),
      String(req.body?.host ?? '%')
    );
    res.status(201).json({ message: 'Рөл сәтті құрылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.delete('/roles', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await dropRole(
      req.adminSession!.pool,
      String(req.body?.roleName ?? ''),
      String(req.body?.host ?? '%')
    );
    res.json({ message: 'Рөл жойылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.post('/roles/assign', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const operation = req.body?.operation === 'REVOKE' ? 'REVOKE' : 'GRANT';
    await assignOrRevokeRole(req.adminSession!.pool, {
      operation,
      roleName: String(req.body?.roleName ?? ''),
      roleHost: String(req.body?.roleHost ?? '%'),
      username: String(req.body?.username ?? ''),
      userHost: String(req.body?.userHost ?? '%'),
      withAdminOption: Boolean(req.body?.withAdminOption),
    });
    res.json({
      message:
        operation === 'GRANT'
          ? 'Рөл пайдаланушыға тағайындалды.'
          : 'Рөл пайдаланушыдан алынып тасталды.',
    });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.post('/roles/default', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const mode = ['ALL', 'NONE', 'SPECIFIC'].includes(req.body?.mode)
      ? req.body.mode
      : 'ALL';
    await setDefaultRole(req.adminSession!.pool, {
      username: String(req.body?.username ?? ''),
      userHost: String(req.body?.userHost ?? '%'),
      mode,
      roleName: typeof req.body?.roleName === 'string' ? req.body.roleName : undefined,
      roleHost: typeof req.body?.roleHost === 'string' ? req.body.roleHost : '%',
    });
    res.json({ message: 'Әдепкі рөл баптауы сақталды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module D: Resource limits
mysqlRouter.put('/resources', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    await updateResourceLimits(req.adminSession!.pool, {
      username: String(req.body?.username ?? ''),
      host: String(req.body?.host ?? '%'),
      maxQueriesPerHour: Number(req.body?.maxQueriesPerHour ?? 0),
      maxUpdatesPerHour: Number(req.body?.maxUpdatesPerHour ?? 0),
      maxConnectionsPerHour: Number(req.body?.maxConnectionsPerHour ?? 0),
      maxUserConnections: Number(req.body?.maxUserConnections ?? 0),
    });
    res.json({ message: 'Ресурс шектеулері жаңартылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module E: System Variables
mysqlRouter.get('/variables', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const scope = req.query.scope === 'SESSION' ? 'SESSION' : 'GLOBAL';
    const variables = await listVariables(req.adminSession!.pool, scope);
    res.json({ variables });
  } catch (err) {
    res.status(500).json({ error: formatMySqlErrorKazakh(err) });
  }
});

mysqlRouter.put('/variables', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const scope = req.body?.scope === 'SESSION' ? 'SESSION' : 'GLOBAL';
    await updateVariable(req.adminSession!.pool, {
      scope,
      name: String(req.body?.name ?? ''),
      value: String(req.body?.value ?? ''),
    });
    res.json({ message: 'Жүйелік айнымалы сәтті жаңартылды.' });
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});

// Module F: MySQL Utilities
mysqlRouter.post('/utilities/run', requireAuthSession, async (req: AuthenticatedRequest, res) => {
  try {
    const payload = req.body as UtilityExecutionPayload;
    const result = await executeUtility(req.adminSession!, payload);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: formatMySqlErrorKazakh(err) });
  }
});
