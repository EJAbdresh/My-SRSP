import React, { useEffect, useState } from 'react';
import { Play, Terminal } from 'lucide-react';
import { api } from '../../services/api';
import type { UtilityExecutionResult, UtilityId } from '../../types/mysql';
import { MYSQL_UTILITIES } from '../../utils/kazakhConstants';

interface UtilitiesModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const UtilitiesModule: React.FC<UtilitiesModuleProps> = ({ onToast }) => {
  const [selectedId, setSelectedId] = useState<UtilityId>('mysql');
  const [databases, setDatabases] = useState<string[]>([]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<UtilityExecutionResult | null>(null);

  // Structured parameters per utility
  const [sqlQuery, setSqlQuery] = useState('SHOW DATABASES;');
  const [adminAction, setAdminAction] = useState('status');
  const [checkDb, setCheckDb] = useState('mysql');
  const [checkMode, setCheckMode] = useState('check');
  const [dumpDb, setDumpDb] = useState('mysql');
  const [dumpTable, setDumpTable] = useState('');
  const [showDb, setShowDb] = useState('');
  const [errorCode, setErrorCode] = useState(1045);

  useEffect(() => {
    api
      .listDatabases()
      .then((res) => {
        setDatabases(res.databases);
        if (res.databases.length > 0) {
          setCheckDb(res.databases[0]);
          setDumpDb(res.databases[0]);
        }
      })
      .catch(() => undefined);
  }, []);

  const currentMeta = MYSQL_UTILITIES.find((u) => u.id === selectedId)!;

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      let payload: Parameters<typeof api.runUtility>[0] = { utility: selectedId };
      if (selectedId === 'mysql') {
        payload.query = sqlQuery;
      } else if (selectedId === 'mysqladmin') {
        payload.action = adminAction;
      } else if (selectedId === 'mysqlcheck') {
        payload.database = checkDb;
        payload.action = checkMode;
      } else if (selectedId === 'mysqldump') {
        payload.database = dumpDb;
        payload.table = dumpTable.trim() || undefined;
      } else if (selectedId === 'mysqlshow') {
        payload.database = showDb.trim() || undefined;
      } else if (selectedId === 'perror') {
        payload.errorCode = errorCode;
      }

      const res = await api.runUtility(payload);
      setResult(res);
      if (res.error) {
        onToast('error', `${selectedId} қатесі`, res.error);
      } else {
        onToast('success', `${selectedId} орындалды`, `${res.durationMs} мс`);
      }
    } catch (err) {
      onToast('error', 'Орындау қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setRunning(false);
    }
  };

  const modeLabel = (mode: UtilityExecutionResult['executionMode']) => {
    if (mode === 'cli') return 'Жүйелік CLI утилитасы';
    if (mode === 'dictionary') return 'Қате кодтарының анықтамалығы';
    return 'Тікелей MySQL хаттамасы (mysql2)';
  };

  return (
    <div className="space-y-6">
      <div className="pb-6 border-b border-dotted border-[#262626]">
        <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
          MySQL утилиталары
        </h1>
        <p className="text-xs text-[#888888] mt-1.5">
          Командалық жол құралдарының сипаттамасы, мысал пәрмендері және сервер арқылы қауіпсіз орындалуы.
        </p>
      </div>

      {/* 6 Utilities Selector Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {MYSQL_UTILITIES.map((util) => {
          const active = util.id === selectedId;
          return (
            <button
              key={util.id}
              type="button"
              onClick={() => {
                setSelectedId(util.id);
                setResult(null);
              }}
              className={`text-left p-5 border transition-colors ${
                active
                  ? 'border-[#F5F5F5] bg-[#0F0F0F]'
                  : 'border-[#222222] bg-[#060606] hover:border-[#444444]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-sm font-semibold text-[#F5F5F5]">
                  {util.name}
                </span>
                <Terminal className="w-3.5 h-3.5 text-[#737373]" />
              </div>
              <p className="text-xs text-[#A3A3A3] mt-2 leading-relaxed">{util.purpose}</p>
            </button>
          );
        })}
      </div>

      {/* Selected Utility Detail + Execution Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 border border-[#222222] bg-[#070707] p-6 space-y-5">
          <div className="pb-3 border-b border-dotted border-[#242424]">
            <h2 className="font-mono text-base font-semibold text-[#F5F5F5]">
              {currentMeta.name}
            </h2>
            <p className="text-xs text-[#A3A3A3] mt-1">{currentMeta.purpose}</p>
          </div>

          <p className="text-xs text-[#888888] leading-relaxed">{currentMeta.description}</p>

          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#888888] mb-2">
              Пәрмен үлгісі
            </p>
            <div className="p-3 bg-[#050505] border border-[#222222] font-mono text-xs text-[#E5E5E5] break-all">
              {currentMeta.exampleCommand}
            </div>
          </div>

          <form onSubmit={handleRun} className="space-y-4 pt-2 border-t border-dotted border-[#242424]">
            {selectedId === 'mysql' && (
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  SQL сұранысы
                </label>
                <textarea
                  rows={4}
                  value={sqlQuery}
                  onChange={(e) => setSqlQuery(e.target.value)}
                  className="w-full bg-[#050505] border border-[#2E2E2E] p-3 text-xs font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
                />
              </div>
            )}

            {selectedId === 'mysqladmin' && (
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Басқару пәрмені
                </label>
                <select
                  value={adminAction}
                  onChange={(e) => setAdminAction(e.target.value)}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  <option value="status">status — Сервер күйі мен көрсеткіштері</option>
                  <option value="ping">ping — Қолжетімділікті тексеру</option>
                  <option value="version">version — Нұсқа және жұмыс уақыты</option>
                  <option value="processlist">processlist — Белсенді ағындар тізімі</option>
                </select>
              </div>
            )}

            {selectedId === 'mysqlcheck' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                    Деректер базасы
                  </label>
                  <select
                    value={checkDb}
                    onChange={(e) => setCheckDb(e.target.value)}
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                  >
                    {databases.map((db) => (
                      <option key={db} value={db}>
                        {db}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                    Режим
                  </label>
                  <select
                    value={checkMode}
                    onChange={(e) => setCheckMode(e.target.value)}
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                  >
                    <option value="check">CHECK — Бүтіндігін тексеру</option>
                    <option value="analyze">ANALYZE — Кілттер статистикасын талдау</option>
                    <option value="optimize">OPTIMIZE — Кестелерді оңтайландыру</option>
                  </select>
                </div>
              </div>
            )}

            {selectedId === 'mysqldump' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                    Деректер базасы
                  </label>
                  <select
                    value={dumpDb}
                    onChange={(e) => setDumpDb(e.target.value)}
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                  >
                    {databases.map((db) => (
                      <option key={db} value={db}>
                        {db}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                    Кесте атауы (міндетті емес)
                  </label>
                  <input
                    type="text"
                    value={dumpTable}
                    onChange={(e) => setDumpTable(e.target.value)}
                    placeholder="Барлық кестелер үшін бос қалдырыңыз"
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                  />
                </div>
              </div>
            )}

            {selectedId === 'mysqlshow' && (
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Деректер базасы (міндетті емес)
                </label>
                <select
                  value={showDb}
                  onChange={(e) => setShowDb(e.target.value)}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  <option value="">Барлық деректер базалары</option>
                  {databases.map((db) => (
                    <option key={db} value={db}>
                      {db}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {selectedId === 'perror' && (
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Қате коды (мысалы: 1045, 1062, 1146, 2003)
                </label>
                <input
                  type="number"
                  min={0}
                  value={errorCode}
                  onChange={(e) => setErrorCode(Number.parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5] tabular-nums"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={running}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white transition-colors disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? 'Орындалуда...' : 'Орындау'}</span>
            </button>
          </form>
        </div>

        {/* Execution Output Console */}
        <div className="lg:col-span-7 border border-[#222222] bg-[#050505] flex flex-col">
          <div className="px-5 py-3.5 border-b border-[#222222] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#888888]">
            <span>Орындалу нәтижесі</span>
            {result && (
              <span className="tabular-nums">
                {modeLabel(result.executionMode)} · {result.durationMs} мс
              </span>
            )}
          </div>

          <div className="p-5 flex-1 min-h-[300px] max-h-[520px] overflow-auto font-mono text-xs">
            {!result ? (
              <div className="text-[#666666]">
                Нәтижені көру үшін сол жақтан параметрлерді таңдап «Орындау» батырмасын басыңыз.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="text-[#888888] border-b border-dotted border-[#222222] pb-2 break-all">
                  $ {result.commandPreview}
                </div>
                {result.error ? (
                  <pre className="whitespace-pre-wrap text-[#E5E5E5] leading-relaxed">
                    Қате: {result.error}
                  </pre>
                ) : (
                  <pre className="whitespace-pre-wrap text-[#F5F5F5] leading-relaxed">
                    {result.output}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
