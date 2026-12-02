import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import mysql from 'mysql2/promise';
import type { AdminSession, MySqlConnectionConfig, SafeConnectionInfo } from '../types/mysql';

const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

const sessions = new Map<string, AdminSession>();

// Optional claimed admin passcode hash when env MYSQL_HOST/MYSQL_USER exist without ADMIN_PASSCODE
let claimedPasscodeSalt: string | null = null;
let claimedPasscodeHash: Buffer | null = null;

export interface AuthenticatedRequest extends Request {
  adminSession?: AdminSession;
}

export function isEnvMySqlConfigured(): boolean {
  return Boolean(process.env.MYSQL_HOST?.trim() && process.env.MYSQL_USER?.trim());
}

export function getEnvMySqlConfig(): MySqlConnectionConfig | null {
  if (!isEnvMySqlConfigured()) return null;
  const parsedPort = Number.parseInt(process.env.MYSQL_PORT || '3306', 10);
  return {
    host: process.env.MYSQL_HOST!.trim(),
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3306,
    user: process.env.MYSQL_USER!.trim(),
    password: process.env.MYSQL_PASSWORD ?? '',
    database: process.env.MYSQL_DATABASE?.trim() || 'mysql',
  };
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length > 0);
}

export function needsPasscodeClaim(): boolean {
  return isEnvMySqlConfigured() && !isEnvPasscodeConfigured() && !claimedPasscodeHash;
}

export function claimInitialPasscode(passcode: string): boolean {
  if (!isEnvMySqlConfigured() || isEnvPasscodeConfigured() || claimedPasscodeHash) {
    return false;
  }
  if (typeof passcode !== 'string' || passcode.length < 6 || passcode.length > 128) {
    return false;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64);
  claimedPasscodeSalt = salt;
  claimedPasscodeHash = hash;
  return true;
}

export function verifyAdminPasscode(candidate: string): boolean {
  if (typeof candidate !== 'string' || candidate.length === 0) return false;

  const envPasscode = process.env.ADMIN_PASSCODE;
  if (envPasscode && envPasscode.length > 0) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPasscode).digest();
    return crypto.timingSafeEqual(a, b);
  }

  if (claimedPasscodeSalt && claimedPasscodeHash) {
    const derived = crypto.scryptSync(candidate, claimedPasscodeSalt, 64);
    return crypto.timingSafeEqual(derived, claimedPasscodeHash);
  }

  return false;
}

export async function createPoolAndVerify(
  config: MySqlConnectionConfig
): Promise<{ pool: mysql.Pool; version: string }> {
  const pool = mysql.createPool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.database || undefined,
    waitForConnections: true,
    connectionLimit: 5,
    connectTimeout: 8000,
    enableKeepAlive: true,
  });

  try {
    const [rows] = await pool.query('SELECT VERSION() AS version');
    const resultRows = rows as Array<{ version?: string }>;
    const version = resultRows[0]?.version || 'MySQL';
    return { pool, version };
  } catch (err) {
    await pool.end().catch(() => undefined);
    throw err;
  }
}

export async function createAdminSession(config: MySqlConnectionConfig): Promise<AdminSession> {
  const { pool, version } = await createPoolAndVerify(config);
  const token = crypto.randomBytes(32).toString('hex');
  const info: SafeConnectionInfo = {
    host: config.host,
    port: config.port,
    user: config.user,
    database: config.database || 'mysql',
    version,
    connectedAt: new Date().toISOString(),
  };

  const session: AdminSession = {
    token,
    pool,
    config: { ...config },
    info,
    lastActivity: Date.now(),
  };

  sessions.set(token, session);
  return session;
}

export function getSessionByToken(token: string): AdminSession | null {
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.lastActivity > SESSION_TTL_MS) {
    session.pool.end().catch(() => undefined);
    sessions.delete(token);
    return null;
  }
  session.lastActivity = Date.now();
  return session;
}

export async function destroySession(token: string): Promise<void> {
  const session = sessions.get(token);
  if (session) {
    sessions.delete(token);
    await session.pool.end().catch(() => undefined);
  }
}

export function requireAuthSession(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Авторизация қажет. MySQL серверіне қосылыңыз немесе жүйеге кіріңіз.',
      code: 'AUTH_REQUIRED',
    });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const session = getSessionByToken(token);
  if (!session) {
    res.status(401).json({
      error: 'Сессия мерзімі аяқталды немесе жарамсыз. Қайта қосылыңыз.',
      code: 'SESSION_EXPIRED',
    });
    return;
  }

  req.adminSession = session;
  next();
}
