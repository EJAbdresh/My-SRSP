import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import mysql from 'mysql2/promise';
import type { RowDataPacket } from 'mysql2/promise';
import type {
  AdminSession,
  UtilityExecutionPayload,
  UtilityExecutionResponse,
} from '../types/mysql';
import { assertValidIdentifier, formatMySqlErrorKazakh } from './mysqlService';

const execFileAsync = promisify(execFile);

const MYSQL_ERRNO_DICTIONARY: Record<number, { symbol: string; kz: string }> = {
  1: { symbol: 'EPERM', kz: 'Операцияға рұқсат жоқ (Operation not permitted).' },
  2: { symbol: 'ENOENT', kz: 'Файл немесе каталог табылмады.' },
  13: { symbol: 'EACCES', kz: 'Файлдық жүйе деңгейінде рұқсат жоқ (Permission denied).' },
  28: { symbol: 'ENOSPC', kz: 'Дискіде бос орын қалмады (No space left on device).' },
  1040: { symbol: 'ER_CON_COUNT_ERROR', kz: 'Қосылымдар саны шегінен асып кетті (Too many connections).' },
  1044: { symbol: 'ER_DBACCESS_DENIED_ERROR', kz: 'Пайдаланушыға осы деректер базасына кіруге тыйым салынған.' },
  1045: { symbol: 'ER_ACCESS_DENIED_ERROR', kz: 'Пайдаланушы аты немесе құпиясөз қате (Access denied).' },
  1049: { symbol: 'ER_BAD_DB_ERROR', kz: 'Белгісіз деректер базасы (Unknown database).' },
  1054: { symbol: 'ER_BAD_FIELD_ERROR', kz: 'Белгісіз баған атауы (Unknown column).' },
  1062: { symbol: 'ER_DUP_ENTRY', kz: 'Бірегей кілт бойынша қайталанатын жазба (Duplicate entry).' },
  1064: { symbol: 'ER_PARSE_ERROR', kz: 'SQL синтаксистік қатесі.' },
  1142: { symbol: 'ER_TABLEACCESS_DENIED_ERROR', kz: 'Кестеге қатынау пәрменіне рұқсат жоқ.' },
  1146: { symbol: 'ER_NO_SUCH_TABLE', kz: 'Кесте табылмады (Table does not exist).' },
  1213: { symbol: 'ER_LOCK_DEADLOCK', kz: 'Транзакциялық тұйықталу (Deadlock) табылды.' },
  1226: { symbol: 'ER_USER_LIMIT_REACHED', kz: 'Пайдаланушының ресурс лимиті асып кетті.' },
  1227: { symbol: 'ER_SPECIFIC_ACCESS_DENIED_ERROR', kz: 'Қол жеткізу шектелген: арнайы артықшылық (SUPER / SYSTEM_VARIABLES_ADMIN) қажет.' },
  1396: { symbol: 'ER_CANNOT_USER', kz: 'CREATE / ALTER / DROP USER операциясы сәтсіз аяқталды.' },
  2002: { symbol: 'CR_CONNECTION_ERROR', kz: 'Жергілікті MySQL серверіне сокет арқылы қосылу мүмкін емес.' },
  2003: { symbol: 'CR_CONN_HOST_ERROR', kz: 'Көрсетілген хост пен порттағы MySQL серверіне қосылу мүмкін емес.' },
  2006: { symbol: 'CR_SERVER_GONE_ERROR', kz: 'MySQL серверімен байланыс үзілді (Server has gone away).' },
  2013: { symbol: 'CR_SERVER_LOST', kz: 'Сұраныс кезінде MySQL серверімен байланыс жоғалды.' },
};

async function binaryExists(bin: string): Promise<boolean> {
  try {
    await execFileAsync('which', [bin], { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
}

async function runCliBinary(
  bin: string,
  args: string[],
  password?: string
): Promise<string> {
  const env = { ...process.env };
  if (password !== undefined) {
    env.MYSQL_PWD = password;
  }
  const { stdout, stderr } = await execFileAsync(bin, args, {
    env,
    timeout: 15000,
    maxBuffer: 1024 * 1024 * 2,
  });
  return [stdout, stderr].filter(Boolean).join('\n').trim();
}

export async function executeUtility(
  session: AdminSession,
  payload: UtilityExecutionPayload
): Promise<UtilityExecutionResponse> {
  const startedAt = Date.now();
  const { config, pool } = session;

  try {
    switch (payload.utility) {
      case 'mysql': {
        const sql = (payload.query || 'SELECT VERSION() AS version, CURRENT_USER() AS current_user;').trim();
        if (!sql) {
          throw new Error('Орындалатын SQL сұранысын енгізіңіз.');
        }
        if (sql.length > 4000) {
          throw new Error('SQL сұранысы 4000 таңбадан аспауы тиіс.');
        }

        const commandPreview = `mysql -h ${config.host} -P ${config.port} -u ${config.user} -p -e "${sql.replace(/\s+/g, ' ')}"`;
        const hasCli = await binaryExists('mysql');
        if (hasCli) {
          const out = await runCliBinary(
            'mysql',
            ['-h', config.host, '-P', String(config.port), '-u', config.user, '--table', '-e', sql],
            config.password
          );
          return {
            utility: 'mysql',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out || 'Сұраныс сәтті орындалды (бос нәтиже).',
          };
        }

        const [result] = await pool.query(sql);
        const formatted = Array.isArray(result)
          ? JSON.stringify(result, null, 2)
          : JSON.stringify(result, null, 2);

        return {
          utility: 'mysql',
          commandPreview,
          executionMode: 'protocol',
          durationMs: Date.now() - startedAt,
          output: formatted,
        };
      }

      case 'mysqladmin': {
        const action = (payload.action || 'status').toLowerCase();
        const allowedActions = new Set(['ping', 'status', 'version', 'processlist', 'extended-status']);
        if (!allowedActions.has(action)) {
          throw new Error('Рұқсат етілмеген mysqladmin әрекеті.');
        }

        const commandPreview = `mysqladmin -h ${config.host} -P ${config.port} -u ${config.user} -p ${action}`;
        const hasCli = await binaryExists('mysqladmin');
        if (hasCli) {
          const out = await runCliBinary(
            'mysqladmin',
            ['-h', config.host, '-P', String(config.port), '-u', config.user, action],
            config.password
          );
          return {
            utility: 'mysqladmin',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out,
          };
        }

        let output = '';
        if (action === 'ping') {
          await pool.query('SELECT 1');
          output = 'mysqld is alive';
        } else if (action === 'version') {
          const [rows] = await pool.query<RowDataPacket[]>(
            "SELECT VERSION() AS Server_version, @@version_comment AS Version_comment, @@uptime AS Uptime"
          );
          output = JSON.stringify(rows[0] ?? {}, null, 2);
        } else if (action === 'processlist') {
          const [rows] = await pool.query<RowDataPacket[]>('SHOW FULL PROCESSLIST');
          output = JSON.stringify(rows, null, 2);
        } else {
          const [rows] = await pool.query<RowDataPacket[]>(
            "SHOW GLOBAL STATUS WHERE Variable_name IN ('Uptime', 'Threads_connected', 'Threads_running', 'Questions', 'Slow_queries', 'Opens', 'Flush_tables', 'Open_tables')"
          );
          output = rows.map((r) => `${r.Variable_name}: ${r.Value}`).join('\n');
        }

        return {
          utility: 'mysqladmin',
          commandPreview,
          executionMode: 'protocol',
          durationMs: Date.now() - startedAt,
          output,
        };
      }

      case 'mysqlcheck': {
        const db = assertValidIdentifier(payload.database || config.database || 'mysql', 'Деректер базасы');
        const mode = (payload.action || 'check').toLowerCase();
        const allowedModes = new Set(['check', 'analyze', 'optimize']);
        if (!allowedModes.has(mode)) {
          throw new Error('Рұқсат етілмеген тексеру режимі.');
        }

        const flag = mode === 'analyze' ? '--analyze' : mode === 'optimize' ? '--optimize' : '--check';
        const commandPreview = `mysqlcheck -h ${config.host} -P ${config.port} -u ${config.user} -p ${flag} ${db}`;
        const hasCli = await binaryExists('mysqlcheck');
        if (hasCli) {
          const out = await runCliBinary(
            'mysqlcheck',
            ['-h', config.host, '-P', String(config.port), '-u', config.user, flag, db],
            config.password
          );
          return {
            utility: 'mysqlcheck',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out,
          };
        }

        const [tables] = await pool.query<RowDataPacket[]>(`SHOW TABLES FROM ${mysql.escapeId(db)}`);
        const tableNames = tables.slice(0, 25).map((r) => String(Object.values(r)[0] ?? ''));
        if (tableNames.length === 0) {
          return {
            utility: 'mysqlcheck',
            commandPreview,
            executionMode: 'protocol',
            durationMs: Date.now() - startedAt,
            output: `«${db}» деректер базасында тексерілетін кестелер табылмады.`,
          };
        }

        const sqlVerb = mode === 'analyze' ? 'ANALYZE TABLE' : mode === 'optimize' ? 'OPTIMIZE TABLE' : 'CHECK TABLE';
        const escapedTargets = tableNames
          .map((t) => `${mysql.escapeId(db)}.${mysql.escapeId(t)}`)
          .join(', ');
        const [rows] = await pool.query<RowDataPacket[]>(`${sqlVerb} ${escapedTargets}`);
        const lines = rows.map(
          (r) => `${r.Table}\t${r.Op}\t${r.Msg_type}\t${r.Msg_text}`
        );
        return {
          utility: 'mysqlcheck',
          commandPreview,
          executionMode: 'protocol',
          durationMs: Date.now() - startedAt,
          output: lines.join('\n'),
        };
      }

      case 'mysqldump': {
        const db = assertValidIdentifier(payload.database || config.database || 'mysql', 'Деректер базасы');
        const table = payload.table ? assertValidIdentifier(payload.table, 'Кесте атауы') : null;
        const commandPreview = table
          ? `mysqldump -h ${config.host} -P ${config.port} -u ${config.user} -p --no-data ${db} ${table}`
          : `mysqldump -h ${config.host} -P ${config.port} -u ${config.user} -p --no-data ${db}`;

        const hasCli = await binaryExists('mysqldump');
        if (hasCli) {
          const args = ['-h', config.host, '-P', String(config.port), '-u', config.user, '--no-data', db];
          if (table) args.push(table);
          const out = await runCliBinary('mysqldump', args, config.password);
          return {
            utility: 'mysqldump',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out,
          };
        }

        const targets = table
          ? [table]
          : (await pool.query<RowDataPacket[]>(`SHOW TABLES FROM ${mysql.escapeId(db)}`))[0]
              .slice(0, 15)
              .map((r) => String(Object.values(r)[0] ?? ''));

        const ddlBlocks: string[] = [
          `-- MYSQL ADMINPRO DDL Экспорт (${db})`,
          `-- Уақыты: ${new Date().toISOString()}`,
          '',
        ];

        for (const tbl of targets) {
          try {
            const [rows] = await pool.query<RowDataPacket[]>(
              `SHOW CREATE TABLE ${mysql.escapeId(db)}.${mysql.escapeId(tbl)}`
            );
            const ddl = rows[0]?.['Create Table'] || rows[0]?.['Create View'] || '';
            if (ddl) {
              ddlBlocks.push(`${ddl};`, '');
            }
          } catch (err) {
            ddlBlocks.push(`-- ${tbl}: ${formatMySqlErrorKazakh(err)}`);
          }
        }

        return {
          utility: 'mysqldump',
          commandPreview,
          executionMode: 'protocol',
          durationMs: Date.now() - startedAt,
          output: ddlBlocks.join('\n'),
        };
      }

      case 'mysqlshow': {
        const db = payload.database ? assertValidIdentifier(payload.database, 'Деректер базасы') : null;
        const commandPreview = db
          ? `mysqlshow -h ${config.host} -P ${config.port} -u ${config.user} -p ${db}`
          : `mysqlshow -h ${config.host} -P ${config.port} -u ${config.user} -p`;

        const hasCli = await binaryExists('mysqlshow');
        if (hasCli) {
          const args = ['-h', config.host, '-P', String(config.port), '-u', config.user];
          if (db) args.push(db);
          const out = await runCliBinary('mysqlshow', args, config.password);
          return {
            utility: 'mysqlshow',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out,
          };
        }

        if (db) {
          const [rows] = await pool.query<RowDataPacket[]>(
            `SHOW TABLE STATUS FROM ${mysql.escapeId(db)}`
          );
          const lines = rows.map(
            (r) => `${r.Name} | Engine: ${r.Engine ?? '-'} | Rows: ${r.Rows ?? 0}`
          );
          return {
            utility: 'mysqlshow',
            commandPreview,
            executionMode: 'protocol',
            durationMs: Date.now() - startedAt,
            output: `Деректер базасы: ${db}\n` + (lines.length ? lines.join('\n') : '(Кестелер жоқ)'),
          };
        }

        const [rows] = await pool.query<RowDataPacket[]>('SHOW DATABASES');
        return {
          utility: 'mysqlshow',
          commandPreview,
          executionMode: 'protocol',
          durationMs: Date.now() - startedAt,
          output: rows.map((r) => `• ${String(Object.values(r)[0] ?? '')}`).join('\n'),
        };
      }

      case 'perror': {
        const code = Number(payload.errorCode ?? 1045);
        if (!Number.isInteger(code) || code < 0 || code > 999999) {
          throw new Error('Қате коды оң бүтін сан болуы тиіс.');
        }

        const commandPreview = `perror ${code}`;
        const hasCli = await binaryExists('perror');
        if (hasCli) {
          const out = await runCliBinary('perror', [String(code)]);
          return {
            utility: 'perror',
            commandPreview,
            executionMode: 'cli',
            durationMs: Date.now() - startedAt,
            output: out,
          };
        }

        const entry = MYSQL_ERRNO_DICTIONARY[code];
        const output = entry
          ? `Қате коды: ${code} (${entry.symbol})\nТүсіндірме: ${entry.kz}`
          : `Қате коды ${code} бойынша жергілікті анықтамалықта жазба табылмады. Кең таралған кодтар: 1045, 1049, 1062, 1064, 1146, 1227, 2002, 2003.`;

        return {
          utility: 'perror',
          commandPreview,
          executionMode: 'dictionary',
          durationMs: Date.now() - startedAt,
          output,
        };
      }

      default:
        throw new Error('Белгісіз утилита таңдалды.');
    }
  } catch (err) {
    return {
      utility: payload.utility,
      commandPreview: payload.utility,
      executionMode: 'protocol',
      durationMs: Date.now() - startedAt,
      output: '',
      error: formatMySqlErrorKazakh(err),
    };
  }
}
