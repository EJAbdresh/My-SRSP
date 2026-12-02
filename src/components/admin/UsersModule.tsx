import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Key, Lock, Unlock, Trash2, Eye, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import type { MySqlUser } from '../../types/mysql';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';

interface UsersModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const UsersModule: React.FC<UsersModuleProps> = ({ onToast }) => {
  const [users, setUsers] = useState<MySqlUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'LOCKED'>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    username: '',
    host: '%',
    password: '',
    plugin: 'caching_sha2_password',
    accountLocked: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState<MySqlUser | null>(null);
  const [editForm, setEditForm] = useState({
    newPassword: '',
    plugin: '',
    accountLocked: false,
  });

  const [grantsTarget, setGrantsTarget] = useState<MySqlUser | null>(null);
  const [grantsList, setGrantsList] = useState<string[]>([]);
  const [grantsLoading, setGrantsLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<MySqlUser | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listUsers();
      setUsers(res.users);
    } catch (err) {
      onToast(
        'error',
        'Пайдаланушыларды жүктеу қатесі',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === 'ACTIVE' && u.accountLocked) return false;
      if (statusFilter === 'LOCKED' && !u.accountLocked) return false;
      if (!q) return true;
      return (
        u.user.toLowerCase().includes(q) ||
        u.host.toLowerCase().includes(q) ||
        u.plugin.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.createUser(newUser);
      onToast('success', 'Сәтті орындалды', res.message);
      setCreateOpen(false);
      setNewUser({
        username: '',
        host: '%',
        password: '',
        plugin: 'caching_sha2_password',
        accountLocked: false,
      });
      await fetchUsers();
    } catch (err) {
      onToast('error', 'Құру қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (user: MySqlUser) => {
    setEditTarget(user);
    setEditForm({
      newPassword: '',
      plugin: user.plugin || 'caching_sha2_password',
      accountLocked: user.accountLocked,
    });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    try {
      const res = await api.updateUser({
        username: editTarget.user,
        host: editTarget.host,
        newPassword: editForm.newPassword || undefined,
        plugin: editForm.newPassword ? editForm.plugin : undefined,
        accountLocked: editForm.accountLocked,
      });
      onToast('success', 'Жаңартылды', res.message);
      setEditTarget(null);
      await fetchUsers();
    } catch (err) {
      onToast('error', 'Өңдеу қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggleLock = async (user: MySqlUser) => {
    try {
      const res = await api.updateUser({
        username: user.user,
        host: user.host,
        accountLocked: !user.accountLocked,
      });
      onToast(
        'success',
        user.accountLocked ? 'Бұғаттан босатылды' : 'Тіркелгі бұғатталды',
        res.message
      );
      await fetchUsers();
    } catch (err) {
      onToast('error', 'Күйді өзгерту қатесі', err instanceof Error ? err.message : undefined);
    }
  };

  const handleViewGrants = async (user: MySqlUser) => {
    setGrantsTarget(user);
    setGrantsLoading(true);
    setGrantsList([]);
    try {
      const res = await api.getGrants(user.user, user.host);
      setGrantsList(res.grants);
    } catch (err) {
      onToast('error', 'Құқықтарды оқу қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setGrantsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await api.deleteUser(deleteTarget.user, deleteTarget.host);
      onToast('success', 'Пайдаланушы жойылды', res.message);
      setDeleteTarget(null);
      await fetchUsers();
    } catch (err) {
      onToast('error', 'Жою қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Пайдаланушылар
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            MySQL тіркелгілерін құру, аутентификация плагиндерін басқару, құпиясөздерді жаңарту және жою.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={fetchUsers}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Жаңарту</span>
          </button>

          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Жаңа пайдаланушы</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Аты, хосты немесе плагині бойынша іздеу..."
            className="w-full bg-[#070707] border border-[#262626] pl-10 pr-4 py-2 text-xs text-[#F5F5F5] placeholder-[#666666] focus:outline-none focus:border-[#F5F5F5]"
          />
        </div>

        <div className="flex items-center gap-1 border border-[#262626] p-1 bg-[#070707] self-start">
          {(
            [
              ['ALL', 'Барлығы'],
              ['ACTIVE', 'Белсенді'],
              ['LOCKED', 'Бұғатталған'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap ${
                statusFilter === key
                  ? 'bg-[#F5F5F5] text-[#050505] font-semibold'
                  : 'text-[#888888] hover:text-[#F5F5F5]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="border border-[#222222] bg-[#060606] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#222222] text-[11px] uppercase tracking-wider text-[#888888]">
              <th className="py-3.5 px-4 font-medium">Пайдаланушы</th>
              <th className="py-3.5 px-4 font-medium">Хост</th>
              <th className="py-3.5 px-4 font-medium">Аутентификация плагині</th>
              <th className="py-3.5 px-4 font-medium">Күйі</th>
              <th className="py-3.5 px-4 font-medium text-right">Әрекеттер</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dotted divide-[#1E1E1E] text-xs">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}>
                  <td colSpan={5} className="py-4 px-4 text-[#666666] font-mono">
                    Деректер жүктелуде...
                  </td>
                </tr>
              ))
            ) : filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-[#888888]">
                  Сүзгі талаптарына сәйкес пайдаланушы табылмады.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => (
                <tr
                  key={`${u.user}@${u.host}`}
                  className="hover:bg-[#0C0C0C] transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-[#F5F5F5] font-medium">
                    {u.user || '(анонимді)'}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#A3A3A3]">{u.host}</td>
                  <td className="py-3 px-4 font-mono text-[#888888]">{u.plugin || '—'}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-[11px] uppercase tracking-wider ${
                        u.accountLocked ? 'text-[#888888]' : 'text-[#F5F5F5]'
                      }`}
                    >
                      {u.accountLocked ? 'Бұғатталған' : 'Белсенді'}
                      {u.passwordExpired ? ' · Мерзімі өткен' : ''}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleViewGrants(u)}
                        title="Артықшылықтарды қарау"
                        className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors"
                        aria-label={`${u.user}@${u.host} артықшылықтарын қарау`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        title="Құпиясөзді / күйін өңдеу"
                        className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors"
                        aria-label={`${u.user}@${u.host} өңдеу`}
                      >
                        <Key className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickToggleLock(u)}
                        title={u.accountLocked ? 'Бұғаттан босату' : 'Бұғаттау'}
                        className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors"
                        aria-label={u.accountLocked ? 'Бұғаттан босату' : 'Бұғаттау'}
                      >
                        {u.accountLocked ? (
                          <Unlock className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(u)}
                        title="Пайдаланушыны жою"
                        className="p-1.5 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#888888] transition-colors"
                        aria-label={`${u.user}@${u.host} жою`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Жаңа MySQL пайдаланушысын құру"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                Пайдаланушы аты
              </label>
              <input
                type="text"
                required
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="app_user"
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                Хост үлгісі
              </label>
              <input
                type="text"
                required
                value={newUser.host}
                onChange={(e) => setNewUser({ ...newUser, host: e.target.value })}
                placeholder="% немесе localhost"
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Құпиясөз
            </label>
            <input
              type="password"
              required
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Аутентификация плагині
            </label>
            <select
              value={newUser.plugin}
              onChange={(e) => setNewUser({ ...newUser, plugin: e.target.value })}
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
            >
              <option value="caching_sha2_password">caching_sha2_password</option>
              <option value="mysql_native_password">mysql_native_password</option>
              <option value="sha256_password">sha256_password</option>
            </select>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#CCCCCC] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={newUser.accountLocked}
              onChange={(e) => setNewUser({ ...newUser, accountLocked: e.target.checked })}
              className="accent-[#F5F5F5]"
            />
            <span>Тіркелгіні бастапқыда бұғатталған күйде құру (ACCOUNT LOCK)</span>
          </label>

          <div className="pt-4 border-t border-dotted border-[#262626] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5]"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white disabled:opacity-50"
            >
              {submitting ? 'Құрылуда...' : 'Пайдаланушыны құру'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit User Modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Пайдаланушыны өңдеу"
        subtitle={editTarget ? `${editTarget.user}@${editTarget.host}` : undefined}
      >
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Жаңа құпиясөз (өзгертпеу үшін бос қалдырыңыз)
            </label>
            <input
              type="password"
              value={editForm.newPassword}
              onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
              placeholder="••••••••"
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
            />
          </div>

          {editForm.newPassword && (
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                Аутентификация плагині
              </label>
              <select
                value={editForm.plugin}
                onChange={(e) => setEditForm({ ...editForm, plugin: e.target.value })}
                className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
              >
                <option value="caching_sha2_password">caching_sha2_password</option>
                <option value="mysql_native_password">mysql_native_password</option>
                <option value="sha256_password">sha256_password</option>
              </select>
            </div>
          )}

          <label className="flex items-center gap-2.5 text-xs text-[#CCCCCC] cursor-pointer">
            <input
              type="checkbox"
              checked={editForm.accountLocked}
              onChange={(e) => setEditForm({ ...editForm, accountLocked: e.target.checked })}
              className="accent-[#F5F5F5]"
            />
            <span>Тіркелгі бұғатталған (ACCOUNT LOCK)</span>
          </label>

          <div className="pt-4 border-t border-dotted border-[#262626] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5]"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white disabled:opacity-50"
            >
              {submitting ? 'Сақталуда...' : 'Сақтау'}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Grants Modal */}
      <Modal
        open={Boolean(grantsTarget)}
        onClose={() => setGrantsTarget(null)}
        title="Пайдаланушы артықшылықтары"
        subtitle={grantsTarget ? `${grantsTarget.user}@${grantsTarget.host}` : undefined}
        maxWidthClass="max-w-2xl"
      >
        {grantsLoading ? (
          <p className="text-xs text-[#888888] font-mono">SHOW GRANTS орындалуда...</p>
        ) : grantsList.length === 0 ? (
          <p className="text-xs text-[#888888]">Тағайындалған артықшылықтар табылмады.</p>
        ) : (
          <div className="space-y-2 font-mono text-xs bg-[#050505] border border-[#242424] p-4">
            {grantsList.map((g, i) => (
              <div key={i} className="py-1.5 border-b border-dotted border-[#1E1E1E] last:border-b-0 break-all">
                {g}
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={submitting}
        title="Пайдаланушыны жоюды растау"
        message={
          deleteTarget
            ? `«${deleteTarget.user}@${deleteTarget.host}» пайдаланушысын біржола жойғыңыз келетініне сенімдісіз бе? Бұл әрекетті қайтару мүмкін емес.`
            : ''
        }
      />
    </div>
  );
};
