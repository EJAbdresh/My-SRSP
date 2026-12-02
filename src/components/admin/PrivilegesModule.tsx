import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from '../../services/api';
import type { MySqlUser } from '../../types/mysql';
import { COLUMN_LEVEL_PRIVILEGES, PRIVILEGE_OPTIONS } from '../../utils/kazakhConstants';

interface PrivilegesModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

type ScopeType = 'GLOBAL' | 'DATABASE' | 'TABLE' | 'COLUMN';

export const PrivilegesModule: React.FC<PrivilegesModuleProps> = ({ onToast }) => {
  const [users, setUsers] = useState<MySqlUser[]>([]);
  const [databases, setDatabases] = useState<string[]>([]);
  const [tables, setTables] = useState<string[]>([]);
  const [columns, setColumns] = useState<string[]>([]);

  const [selectedUserKey, setSelectedUserKey] = useState('');
  const [scope, setScope] = useState<ScopeType>('DATABASE');
  const [selectedDb, setSelectedDb] = useState('');
  const [selectedTable, setSelectedTable] = useState('');
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [selectedPrivileges, setSelectedPrivileges] = useState<string[]>(['SELECT']);
  const [withGrantOption, setWithGrantOption] = useState(false);

  const [grants, setGrants] = useState<string[]>([]);
  const [loadingGrants, setLoadingGrants] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadInitialData = useCallback(async () => {
    try {
      const [userRes, dbRes] = await Promise.all([api.listUsers(), api.listDatabases()]);
      setUsers(userRes.users);
      setDatabases(dbRes.databases);
      if (userRes.users.length > 0 && !selectedUserKey) {
        const first = userRes.users[0];
        setSelectedUserKey(`${first.user}:::${first.host}`);
      }
      if (dbRes.databases.length > 0 && !selectedDb) {
        setSelectedDb(dbRes.databases[0]);
      }
    } catch (err) {
      onToast(
        'error',
        'Деректерді жүктеу қатесі',
        err instanceof Error ? err.message : undefined
      );
    }
  }, [onToast, selectedDb, selectedUserKey]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const parsedAccount = (() => {
    const [username, host] = selectedUserKey.split(':::');
    return username !== undefined && host !== undefined ? { username, host } : null;
  })();

  const fetchGrants = useCallback(async () => {
    if (!parsedAccount) return;
    setLoadingGrants(true);
    try {
      const res = await api.getGrants(parsedAccount.username, parsedAccount.host);
      setGrants(res.grants);
    } catch (err) {
      onToast('error', 'Артықшылықтарды оқу қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setLoadingGrants(false);
    }
  }, [onToast, parsedAccount?.host, parsedAccount?.username]);

  useEffect(() => {
    if (parsedAccount) {
      fetchGrants();
    }
  }, [selectedUserKey]);

  // Load tables when database changes and scope needs tables/columns
  useEffect(() => {
    if (!selectedDb || (scope !== 'TABLE' && scope !== 'COLUMN')) {
      setTables([]);
      setSelectedTable('');
      return;
    }
    api
      .listTables(selectedDb)
      .then((res) => {
        setTables(res.tables);
        setSelectedTable(res.tables[0] || '');
      })
      .catch(() => {
        setTables([]);
        setSelectedTable('');
      });
  }, [selectedDb, scope]);

  // Load columns when table changes and scope is COLUMN
  useEffect(() => {
    if (!selectedDb || !selectedTable || scope !== 'COLUMN') {
      setColumns([]);
      setSelectedColumns([]);
      return;
    }
    api
      .listColumns(selectedDb, selectedTable)
      .then((res) => {
        setColumns(res.columns);
        setSelectedColumns(res.columns.length > 0 ? [res.columns[0]] : []);
      })
      .catch(() => {
        setColumns([]);
        setSelectedColumns([]);
      });
  }, [selectedDb, selectedTable, scope]);

  const togglePrivilege = (privId: string) => {
    setSelectedPrivileges((prev) =>
      prev.includes(privId) ? prev.filter((p) => p !== privId) : [...prev, privId]
    );
  };

  const toggleColumn = (col: string) => {
    setSelectedColumns((prev) =>
      prev.includes(col) ? prev.filter((c) => c !== col) : [...prev, col]
    );
  };

  const availablePrivileges =
    scope === 'COLUMN'
      ? PRIVILEGE_OPTIONS.filter((p) => COLUMN_LEVEL_PRIVILEGES.includes(p.id))
      : PRIVILEGE_OPTIONS;

  const handleApply = async (operation: 'GRANT' | 'REVOKE') => {
    if (!parsedAccount) {
      onToast('error', 'Пайдаланушы таңдалмаған');
      return;
    }
    const validPrivs =
      scope === 'COLUMN'
        ? selectedPrivileges.filter((p) => COLUMN_LEVEL_PRIVILEGES.includes(p))
        : selectedPrivileges;

    if (validPrivs.length === 0) {
      onToast('error', 'Қате', 'Кемінде бір артықшылықты таңдаңыз.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.managePrivilege({
        operation,
        username: parsedAccount.username,
        host: parsedAccount.host,
        scope,
        database: scope !== 'GLOBAL' ? selectedDb : undefined,
        table: scope === 'TABLE' || scope === 'COLUMN' ? selectedTable : undefined,
        columns: scope === 'COLUMN' ? selectedColumns : undefined,
        privileges: validPrivs,
        withGrantOption: operation === 'GRANT' ? withGrantOption : false,
      });
      onToast('success', operation === 'GRANT' ? 'Берілді' : 'Қайтарып алынды', res.message);
      await fetchGrants();
    } catch (err) {
      onToast('error', 'Операция қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Артықшылықтар (GRANT / REVOKE)
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            Жаһандық, деректер базасы, кесте және баған деңгейіндегі қол жеткізу құқықтарын басқару.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchGrants}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors self-start whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Тізімді жаңарту</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Privilege Builder */}
        <div className="lg:col-span-7 border border-[#222222] bg-[#070707] p-6 space-y-6">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
              Пайдаланушыны таңдау
            </label>
            <select
              value={selectedUserKey}
              onChange={(e) => setSelectedUserKey(e.target.value)}
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
            >
              {users.map((u) => (
                <option key={`${u.user}@${u.host}`} value={`${u.user}:::${u.host}`}>
                  {u.user || '(анонимді)'}@{u.host}
                </option>
              ))}
            </select>
          </div>

          {/* Scope Tabs */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
              Қолданылу деңгейі
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#262626] p-1 bg-[#050505] gap-1">
              {(
                [
                  ['GLOBAL', 'Жаһандық (*.*)'],
                  ['DATABASE', 'База (db.*)'],
                  ['TABLE', 'Кесте'],
                  ['COLUMN', 'Баған'],
                ] as Array<[ScopeType, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setScope(key)}
                  className={`py-2 px-2 text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap ${
                    scope === key
                      ? 'bg-[#F5F5F5] text-[#050505] font-semibold'
                      : 'text-[#888888] hover:text-[#F5F5F5]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Target Selectors */}
          {scope !== 'GLOBAL' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                  Деректер базасы
                </label>
                <select
                  value={selectedDb}
                  onChange={(e) => setSelectedDb(e.target.value)}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
                >
                  {databases.map((db) => (
                    <option key={db} value={db}>
                      {db}
                    </option>
                  ))}
                </select>
              </div>

              {(scope === 'TABLE' || scope === 'COLUMN') && (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                    Кесте
                  </label>
                  <select
                    value={selectedTable}
                    onChange={(e) => setSelectedTable(e.target.value)}
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
                  >
                    {tables.length === 0 ? (
                      <option value="">Кестелер жоқ</option>
                    ) : (
                      tables.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>
          )}

          {scope === 'COLUMN' && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                Бағандарды таңдау
              </label>
              {columns.length === 0 ? (
                <p className="text-xs text-[#666666]">Кесте бағандары табылмады.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {columns.map((col) => {
                    const active = selectedColumns.includes(col);
                    return (
                      <button
                        key={col}
                        type="button"
                        onClick={() => toggleColumn(col)}
                        className={`px-2.5 py-1 border text-xs font-mono transition-colors ${
                          active
                            ? 'bg-[#F5F5F5] text-[#050505] border-[#F5F5F5]'
                            : 'bg-[#050505] text-[#A3A3A3] border-[#2A2A2A] hover:border-[#666666]'
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Privileges Matrix */}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
              Артықшылықтар тізімі
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
              {availablePrivileges.map((priv) => {
                const checked = selectedPrivileges.includes(priv.id);
                return (
                  <label
                    key={priv.id}
                    className={`flex items-start gap-2.5 p-2.5 border cursor-pointer transition-colors ${
                      checked
                        ? 'border-[#737373] bg-[#111111]'
                        : 'border-[#1E1E1E] bg-[#050505] hover:border-[#333333]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePrivilege(priv.id)}
                      className="mt-0.5 accent-[#F5F5F5]"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-[#F5F5F5]">{priv.label}</div>
                      <div className="text-[11px] text-[#888888]">{priv.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#CCCCCC] cursor-pointer">
            <input
              type="checkbox"
              checked={withGrantOption}
              onChange={(e) => setWithGrantOption(e.target.checked)}
              className="accent-[#F5F5F5]"
            />
            <span>Басқаларға құқық беру мүмкіндігімен (WITH GRANT OPTION)</span>
          </label>

          <div className="pt-3 border-t border-dotted border-[#262626] flex flex-wrap gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleApply('GRANT')}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Құқық беру (GRANT)</span>
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleApply('REVOKE')}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#444444] text-[#F5F5F5] text-xs uppercase tracking-wider hover:border-[#F5F5F5] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <ShieldOff className="w-3.5 h-3.5" />
              <span>Қайтарып алу (REVOKE)</span>
            </button>
          </div>
        </div>

        {/* Right: Current Assigned Grants */}
        <div className="lg:col-span-5 border border-[#222222] bg-[#050505] p-6 space-y-4">
          <div className="pb-3 border-b border-dotted border-[#242424]">
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#F5F5F5]">
              Ағымдағы тағайындалған құқықтар
            </h2>
            {parsedAccount && (
              <p className="font-mono text-xs text-[#888888] mt-1">
                {parsedAccount.username}@{parsedAccount.host}
              </p>
            )}
          </div>

          {loadingGrants ? (
            <p className="font-mono text-xs text-[#888888]">Жүктелуде...</p>
          ) : grants.length === 0 ? (
            <p className="text-xs text-[#888888]">
              Бұл пайдаланушы үшін артықшылықтар тізімі бос.
            </p>
          ) : (
            <div className="space-y-2.5 font-mono text-xs">
              {grants.map((grant, idx) => (
                <div
                  key={idx}
                  className="p-3 border border-[#1E1E1E] bg-[#080808] text-[#E5E5E5] break-all leading-relaxed"
                >
                  {grant}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
