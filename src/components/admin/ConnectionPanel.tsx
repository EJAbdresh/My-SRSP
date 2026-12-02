import React, { useState } from 'react';
import { Check, AlertTriangle, RefreshCw, Unplug, KeyRound } from 'lucide-react';
import { api } from '../../services/api';
import type {
  MySqlConnectionInput,
  PublicServerStatus,
  SafeConnectionInfo,
  ServerSummary,
} from '../../types/mysql';
import { formatUptimeKazakh } from '../../utils/kazakhConstants';

interface ConnectionPanelProps {
  connectionInfo: SafeConnectionInfo | null;
  summary: ServerSummary | null;
  publicStatus: PublicServerStatus | null;
  onAuthenticated: (token: string, info: SafeConnectionInfo) => void;
  onDisconnect: () => void;
  onRefreshSummary: () => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const ConnectionPanel: React.FC<ConnectionPanelProps> = ({
  connectionInfo,
  summary,
  publicStatus,
  onAuthenticated,
  onDisconnect,
  onRefreshSummary,
  onToast,
}) => {
  const [form, setForm] = useState<MySqlConnectionInput>({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: '',
    database: 'mysql',
  });
  const [testing, setTesting] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);

  const [envPasscode, setEnvPasscode] = useState('');
  const [envLoading, setEnvLoading] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.testConnection(form);
      setTestResult({
        ok: true,
        message: res.message || `Қосылым расталды (${res.version || 'MySQL'}).`,
        latencyMs: res.latencyMs,
      });
      onToast('success', 'Қосылым тексерілді', `${res.version || 'MySQL'} · ${res.latencyMs} мс`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Қосылым сәтсіз аяқталды.';
      setTestResult({ ok: false, message: msg });
      onToast('error', 'Тексеру қатесі', msg);
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    setTestResult(null);
    try {
      const res = await api.connect(form);
      // Clear password from component state immediately after authenticating
      setForm((prev) => ({ ...prev, password: '' }));
      onAuthenticated(res.token, res.connectionInfo);
      onToast('success', 'Серверге қосылды', `${res.connectionInfo.host}:${res.connectionInfo.port}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Серверге қосылу мүмкін болмады.';
      setTestResult({ ok: false, message: msg });
      onToast('error', 'Қосылу қатесі', msg);
    } finally {
      setConnecting(false);
    }
  };

  const handleEnvLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnvLoading(true);
    try {
      const res = await api.loginWithEnv(envPasscode);
      setEnvPasscode('');
      onAuthenticated(res.token, res.connectionInfo);
      onToast('success', 'Жүйеге кіру сәтті', `${res.connectionInfo.host}:${res.connectionInfo.port}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Авторизация сәтсіз.';
      onToast('error', 'Кіру қатесі', msg);
    } finally {
      setEnvLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Қосылым баптаулары
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            MySQL серверінің байланыс параметрлерін баптау, тексеру және қауіпсіз сессия ашу.
          </p>
        </div>

        {connectionInfo && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRefreshSummary}
              className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Жаңарту</span>
            </button>
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#404040] bg-[#111111] text-xs uppercase tracking-wider text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#050505] transition-colors whitespace-nowrap"
            >
              <Unplug className="w-3.5 h-3.5" />
              <span>Байланысты үзу</span>
            </button>
          </div>
        )}
      </div>

      {/* Active session status overview */}
      {connectionInfo && (
        <div className="border border-[#262626] bg-[#080808] p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-dotted border-[#242424]">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]">
              Белсенді қосылым күйі: Қосылған
            </span>
            <span className="font-mono text-xs text-[#888888] tabular-nums">
              {connectionInfo.user}@{connectionInfo.host}:{connectionInfo.port}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-5 gap-6 pt-5">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#888888]">Нұсқасы</p>
              <p className="font-mono text-sm text-[#F5F5F5] mt-1.5 tabular-nums">
                {summary?.version || connectionInfo.version}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#888888]">Деректер базалары</p>
              <p className="font-mono text-sm text-[#F5F5F5] mt-1.5 tabular-nums">
                {summary?.databaseCount ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#888888]">Пайдаланушылар</p>
              <p className="font-mono text-sm text-[#F5F5F5] mt-1.5 tabular-nums">
                {summary?.userCount ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#888888]">Белсенді қосылымдар</p>
              <p className="font-mono text-sm text-[#F5F5F5] mt-1.5 tabular-nums">
                {summary?.activeConnections ?? '—'}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#888888]">Жұмыс уақыты</p>
              <p className="font-mono text-sm text-[#F5F5F5] mt-1.5 tabular-nums">
                {formatUptimeKazakh(summary?.uptimeSeconds ?? null)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Env-based sign-in / first-run passcode claim if server env MYSQL_* is set */}
      {!connectionInfo && publicStatus?.envConfigured && (
        <div className="border border-[#2A2A2A] bg-[#080808] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <KeyRound className="w-4 h-4 text-[#F5F5F5] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#F5F5F5]">
                {publicStatus.requiresPasscodeClaim
                  ? 'Бастапқы әкімші құпиякодын орнату'
                  : 'Серверлік конфигурация арқылы кіру'}
              </h2>
              <p className="text-xs text-[#888888] mt-1 leading-relaxed">
                {publicStatus.requiresPasscodeClaim
                  ? `Серверде ${publicStatus.hostLabel} мекенжайы бойынша MySQL орта айнымалылары бапталған. Алғашқы кіру үшін әкімші құпиякодын (кемінде 6 таңба) орнатыңыз.`
                  : `Серверде ${publicStatus.hostLabel} мекенжайы бойынша MySQL қосылымы бапталған. Кіру үшін әкімші құпиякодын енгізіңіз.`}
              </p>
            </div>
          </div>

          <form onSubmit={handleEnvLogin} className="flex flex-col sm:flex-row gap-3">
            <input
              type="password"
              value={envPasscode}
              onChange={(e) => setEnvPasscode(e.target.value)}
              placeholder={
                publicStatus.requiresPasscodeClaim
                  ? 'Жаңа әкімші құпиякоды (кемінде 6 таңба)'
                  : 'Әкімші құпиякоды'
              }
              required
              minLength={publicStatus.requiresPasscodeClaim ? 6 : 1}
              className="flex-1 bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder-[#666666] focus:outline-none focus:border-[#F5F5F5]"
            />
            <button
              type="submit"
              disabled={envLoading}
              className="px-5 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {envLoading
                ? 'Тексерілуде...'
                : publicStatus.requiresPasscodeClaim
                  ? 'Құпиякодты бекіту және кіру'
                  : 'Кіру'}
            </button>
          </form>
        </div>
      )}

      {/* Main MySQL Connection Configuration Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <form onSubmit={handleConnect} className="lg:col-span-7 border border-[#222222] bg-[#070707] p-6 space-y-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] pb-3 border-b border-dotted border-[#242424]">
            Тікелей MySQL серверіне қосылу
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                Хост (Host)
              </label>
              <input
                type="text"
                value={form.host}
                onChange={(e) => setForm({ ...form, host: e.target.value })}
                placeholder="127.0.0.1 немесе db.example.com"
                required
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] placeholder-[#555555] focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                Порт (Port)
              </label>
              <input
                type="number"
                min={1}
                max={65535}
                value={form.port}
                onChange={(e) =>
                  setForm({ ...form, port: Number.parseInt(e.target.value, 10) || 3306 })
                }
                required
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] tabular-nums focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                Пайдаланушы аты (Username)
              </label>
              <input
                type="text"
                value={form.user}
                onChange={(e) => setForm({ ...form, user: e.target.value })}
                placeholder="root"
                required
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] placeholder-[#555555] focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
                Құпиясөз (Password)
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] placeholder-[#555555] focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-2">
              Деректер базасы (Database name)
            </label>
            <input
              type="text"
              value={form.database}
              onChange={(e) => setForm({ ...form, database: e.target.value })}
              placeholder="mysql"
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3.5 py-2.5 text-sm font-mono text-[#F5F5F5] placeholder-[#555555] focus:outline-none focus:border-[#F5F5F5]"
            />
          </div>

          {testResult && (
            <div
              className={`p-4 border text-xs leading-relaxed flex items-start gap-3 ${
                testResult.ok
                  ? 'border-[#555555] bg-[#0B0B0B] text-[#F5F5F5]'
                  : 'border-[#555555] bg-[#0D0D0D] text-[#E5E5E5]'
              }`}
            >
              {testResult.ok ? (
                <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#F5F5F5]" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5F5F5]" />
              )}
              <div className="space-y-1">
                <p>{testResult.message}</p>
                {testResult.latencyMs !== undefined && (
                  <p className="font-mono text-[11px] text-[#888888] tabular-nums">
                    Жауап уақыты: {testResult.latencyMs} мс
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleTest}
              disabled={testing || connecting}
              className="px-5 py-2.5 border border-[#3A3A3A] text-xs uppercase tracking-[0.12em] text-[#E5E5E5] hover:border-[#F5F5F5] hover:text-[#F5F5F5] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {testing ? 'Тексерілуде...' : 'Қосылымды тексеру'}
            </button>

            <button
              type="submit"
              disabled={connecting || testing}
              className="px-6 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-white transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              {connecting ? 'Қосылуда...' : 'Серверге қосылу'}
            </button>
          </div>
        </form>

        {/* Connection Requirements & Configuration Guide in Kazakh */}
        <div className="lg:col-span-5 border border-[#222222] bg-[#050505] p-6 space-y-5">
          <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#F5F5F5] pb-3 border-b border-dotted border-[#242424]">
            Баптау талаптары
          </h2>

          <div className="space-y-4 text-xs text-[#A3A3A3] leading-relaxed">
            <p>
              MYSQL ADMINPRO нақты MySQL серверімен (MySQL 5.7 / 8.0 / MariaDB) Express API
              және <span className="font-mono text-[#F5F5F5]">mysql2/promise</span> хаттамасы
              арқылы тікелей жұмыс істейді.
            </p>

            <div className="space-y-2 border-t border-dotted border-[#222222] pt-3">
              <p className="text-[#F5F5F5] font-medium uppercase tracking-wider text-[11px]">
                Қажетті серверлік шарттар:
              </p>
              <ul className="space-y-2 text-[#888888]">
                <li>1. MySQL сервері TCP/IP желісі арқылы қолжетімді болуы тиіс (әдепкі порт 3306).</li>
                <li>
                  2. Пайдаланушы тіркелгісінде <span className="font-mono text-[#CCCCCC]">CREATE USER</span>,{' '}
                  <span className="font-mono text-[#CCCCCC]">GRANT OPTION</span> және{' '}
                  <span className="font-mono text-[#CCCCCC]">mysql.*</span> кестелерін оқу құқығы болуы қажет.
                </li>
                <li>
                  3. Орта айнымалылары арқылы қосу үшін серверлік <span className="font-mono text-[#CCCCCC]">.env</span> файлында{' '}
                  <span className="font-mono text-[#CCCCCC]">MYSQL_HOST</span>,{' '}
                  <span className="font-mono text-[#CCCCCC]">MYSQL_USER</span>,{' '}
                  <span className="font-mono text-[#CCCCCC]">MYSQL_PASSWORD</span> мәндерін көрсетіңіз.
                </li>
                <li>
                  4. Құпиясөздер браузер жадында сақталмайды және тек серверлік сессия ішінде қолданылады.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
