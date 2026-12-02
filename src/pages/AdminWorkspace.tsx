import React from 'react';
import {
  Database,
  Users,
  Shield,
  Layers,
  Gauge,
  Sliders,
  Terminal,
  ArrowLeft,
} from 'lucide-react';
import type {
  AdminModuleId,
  PublicServerStatus,
  SafeConnectionInfo,
  ServerSummary,
} from '../types/mysql';
import { ConnectionPanel } from '../components/admin/ConnectionPanel';
import { UsersModule } from '../components/admin/UsersModule';
import { PrivilegesModule } from '../components/admin/PrivilegesModule';
import { RolesModule } from '../components/admin/RolesModule';
import { ResourcesModule } from '../components/admin/ResourcesModule';
import { VariablesModule } from '../components/admin/VariablesModule';
import { UtilitiesModule } from '../components/admin/UtilitiesModule';

interface AdminWorkspaceProps {
  activeModule: AdminModuleId;
  onSelectModule: (mod: AdminModuleId) => void;
  onGoHome: () => void;
  connectionInfo: SafeConnectionInfo | null;
  summary: ServerSummary | null;
  publicStatus: PublicServerStatus | null;
  onAuthenticated: (token: string, info: SafeConnectionInfo) => void;
  onDisconnect: () => void;
  onRefreshSummary: () => void;
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

const MODULES: Array<{
  id: AdminModuleId;
  label: string;
  code: string;
  requiresConnection: boolean;
  icon: React.ReactNode;
}> = [
  {
    id: 'connection',
    label: 'Қосылым баптаулары',
    code: '00',
    requiresConnection: false,
    icon: <Database className="w-4 h-4" />,
  },
  {
    id: 'users',
    label: 'Пайдаланушылар',
    code: 'A',
    requiresConnection: true,
    icon: <Users className="w-4 h-4" />,
  },
  {
    id: 'privileges',
    label: 'Артықшылықтар',
    code: 'B',
    requiresConnection: true,
    icon: <Shield className="w-4 h-4" />,
  },
  {
    id: 'roles',
    label: 'Рөлдер жүйесі',
    code: 'C',
    requiresConnection: true,
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'resources',
    label: 'Ресурстарды шектеу',
    code: 'D',
    requiresConnection: true,
    icon: <Gauge className="w-4 h-4" />,
  },
  {
    id: 'variables',
    label: 'Жүйелік айнымалылар',
    code: 'E',
    requiresConnection: true,
    icon: <Sliders className="w-4 h-4" />,
  },
  {
    id: 'utilities',
    label: 'MySQL утилиталары',
    code: 'F',
    requiresConnection: true,
    icon: <Terminal className="w-4 h-4" />,
  },
];

export const AdminWorkspace: React.FC<AdminWorkspaceProps> = ({
  activeModule,
  onSelectModule,
  onGoHome,
  connectionInfo,
  summary,
  publicStatus,
  onAuthenticated,
  onDisconnect,
  onRefreshSummary,
  onToast,
}) => {
  const currentMeta = MODULES.find((m) => m.id === activeModule) || MODULES[0];
  const needsConnection = currentMeta.requiresConnection && !connectionInfo;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#050505] text-[#F5F5F5]">
      <div className="max-w-[1400px] mx-auto flex flex-col lg:flex-row">
        {/* Sidebar */}
        <aside className="lg:w-[260px] shrink-0 border-b lg:border-b-0 lg:border-r border-dotted border-[#262626] p-5 sm:p-6">
          <div className="mb-6 pb-4 border-b border-dotted border-[#222222] flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#888888]">
              Басқару модульдері
            </span>
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-[#888888] hover:text-[#F5F5F5]"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Басты бет</span>
            </button>
          </div>

          <nav className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5" aria-label="Әкімшілендіру модульдері">
            {MODULES.map((mod) => {
              const active = activeModule === mod.id;
              const locked = mod.requiresConnection && !connectionInfo;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectModule(mod.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-xs tracking-wide border transition-colors ${
                    active
                      ? 'border-[#F5F5F5] bg-[#101010] text-[#F5F5F5] font-medium'
                      : 'border-transparent text-[#999999] hover:text-[#F5F5F5] hover:border-[#242424]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    {mod.icon}
                    <span className="truncate">{mod.label}</span>
                  </span>
                  <span className="font-mono text-[10px] text-[#666666] ml-2 shrink-0">
                    {locked ? '—' : mod.code}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Connection indicator */}
          <div className="mt-8 pt-5 border-t border-dotted border-[#222222] text-xs space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider text-[#888888]">Сервер күйі</p>
            {connectionInfo ? (
              <div className="font-mono text-[11px] text-[#E5E5E5] space-y-1">
                <p>Қосылған: {connectionInfo.host}:{connectionInfo.port}</p>
                <p className="text-[#888888]">Тіркелгі: {connectionInfo.user}</p>
              </div>
            ) : (
              <p className="text-[11px] text-[#737373]">
                Белсенді сессия жоқ. Модульдерді ашу үшін қосылым орнатыңыз.
              </p>
            )}
          </div>
        </aside>

        {/* Main Workspace Content */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10">
          {/* Breadcrumb Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-[11px] uppercase tracking-[0.14em] text-[#888888]">
            <div>
              <span>Басқару ортасы</span>
              <span className="mx-2">/</span>
              <span className="text-[#F5F5F5]">{currentMeta.label}</span>
            </div>
            {connectionInfo && (
              <div className="font-mono text-[11px] text-[#888888] tabular-nums">
                {connectionInfo.version} · {connectionInfo.database}
              </div>
            )}
          </div>

          {needsConnection ? (
            <div className="space-y-8">
              <div className="border border-[#2E2E2E] bg-[#080808] p-6">
                <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#F5F5F5]">
                  MySQL серверіне қосылу қажет
                </h2>
                <p className="text-xs text-[#A3A3A3] mt-2 leading-relaxed max-w-2xl">
                  «{currentMeta.label}» модулі нақты MySQL серверімен жұмыс істейді. Жалғастыру
                  үшін төмендегі қосылым параметрлерін енгізіп серверге қосылыңыз.
                </p>
              </div>
              <ConnectionPanel
                connectionInfo={connectionInfo}
                summary={summary}
                publicStatus={publicStatus}
                onAuthenticated={onAuthenticated}
                onDisconnect={onDisconnect}
                onRefreshSummary={onRefreshSummary}
                onToast={onToast}
              />
            </div>
          ) : (
            <>
              {activeModule === 'connection' && (
                <ConnectionPanel
                  connectionInfo={connectionInfo}
                  summary={summary}
                  publicStatus={publicStatus}
                  onAuthenticated={onAuthenticated}
                  onDisconnect={onDisconnect}
                  onRefreshSummary={onRefreshSummary}
                  onToast={onToast}
                />
              )}
              {activeModule === 'users' && <UsersModule onToast={onToast} />}
              {activeModule === 'privileges' && <PrivilegesModule onToast={onToast} />}
              {activeModule === 'roles' && <RolesModule onToast={onToast} />}
              {activeModule === 'resources' && <ResourcesModule onToast={onToast} />}
              {activeModule === 'variables' && <VariablesModule onToast={onToast} />}
              {activeModule === 'utilities' && <UtilitiesModule onToast={onToast} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
};
