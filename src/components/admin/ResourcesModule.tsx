import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, SlidersHorizontal } from 'lucide-react';
import { api } from '../../services/api';
import type { MySqlUser } from '../../types/mysql';
import { Modal } from '../common/Modal';

interface ResourcesModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const ResourcesModule: React.FC<ResourcesModuleProps> = ({ onToast }) => {
  const [users, setUsers] = useState<MySqlUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [editTarget, setEditTarget] = useState<MySqlUser | null>(null);
  const [limits, setLimits] = useState({
    maxQueriesPerHour: 0,
    maxUpdatesPerHour: 0,
    maxConnectionsPerHour: 0,
    maxUserConnections: 0,
  });
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listUsers();
      setUsers(res.users);
    } catch (err) {
      onToast('error', 'Деректерді жүктеу қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.user.toLowerCase().includes(q) || u.host.toLowerCase().includes(q)
    );
  }, [users, search]);

  const openEditor = (user: MySqlUser) => {
    setEditTarget(user);
    setLimits({
      maxQueriesPerHour: user.maxQueriesPerHour,
      maxUpdatesPerHour: user.maxUpdatesPerHour,
      maxConnectionsPerHour: user.maxConnectionsPerHour,
      maxUserConnections: user.maxUserConnections,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      const res = await api.updateResourceLimits({
        username: editTarget.user,
        host: editTarget.host,
        ...limits,
      });
      onToast('success', 'Шектеулер сақталды', res.message);
      setEditTarget(null);
      await fetchUsers();
    } catch (err) {
      onToast('error', 'Жаңарту қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const formatLimit = (v: number) => (v === 0 ? '0 (шексіз)' : String(v));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Ресурстарды шектеу
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            Әрбір пайдаланушы үшін сағаттық сұраныс, жаңарту және бір мезгілдегі қосылым лимиттерін басқару.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchUsers}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] self-start whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Жаңарту</span>
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Пайдаланушы бойынша іздеу..."
          className="w-full bg-[#070707] border border-[#262626] pl-10 pr-4 py-2 text-xs text-[#F5F5F5] placeholder-[#666666] focus:outline-none focus:border-[#F5F5F5]"
        />
      </div>

      <div className="border border-[#222222] bg-[#060606] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#222222] text-[11px] uppercase tracking-wider text-[#888888]">
              <th className="py-3.5 px-4 font-medium">Тіркелгі</th>
              <th className="py-3.5 px-4 font-medium text-right">MAX_QUERIES_PER_HOUR</th>
              <th className="py-3.5 px-4 font-medium text-right">MAX_UPDATES_PER_HOUR</th>
              <th className="py-3.5 px-4 font-medium text-right">MAX_CONNECTIONS_PER_HOUR</th>
              <th className="py-3.5 px-4 font-medium text-right">MAX_USER_CONNECTIONS</th>
              <th className="py-3.5 px-4 font-medium text-right">Баптау</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dotted divide-[#1E1E1E] text-xs">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-6 px-4 font-mono text-[#888888]">
                  Жүктелуде...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-[#888888]">
                  Пайдаланушылар табылмады.
                </td>
              </tr>
            ) : (
              filtered.map((u) => (
                <tr key={`${u.user}@${u.host}`} className="hover:bg-[#0C0C0C]">
                  <td className="py-3 px-4 font-mono text-[#F5F5F5]">
                    {u.user}
                    <span className="text-[#737373]">@{u.host}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-right tabular-nums text-[#CCCCCC]">
                    {formatLimit(u.maxQueriesPerHour)}
                  </td>
                  <td className="py-3 px-4 font-mono text-right tabular-nums text-[#CCCCCC]">
                    {formatLimit(u.maxUpdatesPerHour)}
                  </td>
                  <td className="py-3 px-4 font-mono text-right tabular-nums text-[#CCCCCC]">
                    {formatLimit(u.maxConnectionsPerHour)}
                  </td>
                  <td className="py-3 px-4 font-mono text-right tabular-nums text-[#CCCCCC]">
                    {formatLimit(u.maxUserConnections)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openEditor(u)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#2E2E2E] text-[11px] uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Өзгерту</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Ресурс шектеулерін өзгерту"
        subtitle={
          editTarget
            ? `${editTarget.user}@${editTarget.host} (0 мәні — шектеусіз)`
            : undefined
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {[
            { key: 'maxQueriesPerHour', label: 'MAX_QUERIES_PER_HOUR' },
            { key: 'maxUpdatesPerHour', label: 'MAX_UPDATES_PER_HOUR' },
            { key: 'maxConnectionsPerHour', label: 'MAX_CONNECTIONS_PER_HOUR' },
            { key: 'maxUserConnections', label: 'MAX_USER_CONNECTIONS' },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-[11px] font-mono text-[#888888] mb-1.5">
                {item.label}
              </label>
              <input
                type="number"
                min={0}
                value={limits[item.key as keyof typeof limits]}
                onChange={(e) =>
                  setLimits({
                    ...limits,
                    [item.key]: Math.max(0, Number.parseInt(e.target.value, 10) || 0),
                  })
                }
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] tabular-nums focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>
          ))}

          <div className="pt-4 border-t border-dotted border-[#262626] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC]"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider"
            >
              {saving ? 'Сақталуда...' : 'Сақтау'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
