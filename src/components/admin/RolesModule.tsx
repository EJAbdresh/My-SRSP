import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Eye, RefreshCw, UserPlus, UserMinus } from 'lucide-react';
import { api } from '../../services/api';
import type { MySqlUser, RoleSummary } from '../../types/mysql';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';

interface RolesModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const RolesModule: React.FC<RolesModuleProps> = ({ onToast }) => {
  const [supported, setSupported] = useState(true);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [roles, setRoles] = useState<RoleSummary[]>([]);
  const [users, setUsers] = useState<MySqlUser[]>([]);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newRole, setNewRole] = useState({ roleName: '', host: '%' });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<RoleSummary | null>(null);
  const [viewGrantsRole, setViewGrantsRole] = useState<RoleSummary | null>(null);
  const [roleGrants, setRoleGrants] = useState<string[]>([]);

  const [assignForm, setAssignForm] = useState({
    roleKey: '',
    userKey: '',
    withAdminOption: false,
  });

  const [defaultRoleForm, setDefaultRoleForm] = useState({
    userKey: '',
    mode: 'ALL' as 'ALL' | 'NONE' | 'SPECIFIC',
    roleKey: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rolesRes, usersRes] = await Promise.all([api.listRoles(), api.listUsers()]);
      setSupported(rolesRes.supported);
      setNote(rolesRes.note);
      setRoles(rolesRes.roles);
      setUsers(usersRes.users);

      if (rolesRes.roles.length > 0 && !assignForm.roleKey) {
        const firstR = `${rolesRes.roles[0].roleName}:::${rolesRes.roles[0].roleHost}`;
        setAssignForm((p) => ({ ...p, roleKey: firstR }));
        setDefaultRoleForm((p) => ({ ...p, roleKey: firstR }));
      }
      if (usersRes.users.length > 0 && !assignForm.userKey) {
        const firstU = `${usersRes.users[0].user}:::${usersRes.users[0].host}`;
        setAssignForm((p) => ({ ...p, userKey: firstU }));
        setDefaultRoleForm((p) => ({ ...p, userKey: firstU }));
      }
    } catch (err) {
      onToast('error', 'Рөлдерді жүктеу қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [onToast, assignForm.roleKey, assignForm.userKey]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.createRole(newRole.roleName, newRole.host);
      onToast('success', 'Рөл құрылды', res.message);
      setCreateOpen(false);
      setNewRole({ roleName: '', host: '%' });
      await loadData();
    } catch (err) {
      onToast('error', 'Рөл құру қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      const res = await api.dropRole(deleteTarget.roleName, deleteTarget.roleHost);
      onToast('success', 'Рөл жойылды', res.message);
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      onToast('error', 'Жою қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewRoleGrants = async (role: RoleSummary) => {
    setViewGrantsRole(role);
    setRoleGrants([]);
    try {
      const res = await api.getGrants(role.roleName, role.roleHost);
      setRoleGrants(res.grants);
    } catch (err) {
      onToast('error', 'Құқықтарды оқу қатесі', err instanceof Error ? err.message : undefined);
    }
  };

  const handleAssignOrRevoke = async (operation: 'GRANT' | 'REVOKE') => {
    const [roleName, roleHost] = assignForm.roleKey.split(':::');
    const [username, userHost] = assignForm.userKey.split(':::');
    if (!roleName || !username) {
      onToast('error', 'Қате', 'Рөл мен пайдаланушыны таңдаңыз.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.assignOrRevokeRole({
        operation,
        roleName,
        roleHost,
        username,
        userHost,
        withAdminOption: assignForm.withAdminOption,
      });
      onToast('success', 'Сәтті орындалды', res.message);
      await loadData();
    } catch (err) {
      onToast('error', 'Операция қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetDefaultRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const [username, userHost] = defaultRoleForm.userKey.split(':::');
    const [roleName, roleHost] = defaultRoleForm.roleKey.split(':::');
    if (!username) return;

    setSubmitting(true);
    try {
      const res = await api.setDefaultRole({
        username,
        userHost,
        mode: defaultRoleForm.mode,
        roleName: defaultRoleForm.mode === 'SPECIFIC' ? roleName : undefined,
        roleHost: defaultRoleForm.mode === 'SPECIFIC' ? roleHost : undefined,
      });
      onToast('success', 'Әдепкі рөл сақталды', res.message);
    } catch (err) {
      onToast('error', 'Сақтау қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Рөлдер жүйесі (MySQL Roles)
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            Рөлдерді құру, пайдаланушыларға тағайындау, қайтарып алу және әдепкі рөлдерді орнату.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Жаңарту</span>
          </button>

          {supported && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Жаңа рөл</span>
            </button>
          )}
        </div>
      </div>

      {!supported ? (
        <div className="border border-[#2E2E2E] bg-[#080808] p-6 text-sm text-[#CCCCCC]">
          {note}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Roles List */}
          <div className="lg:col-span-7 border border-[#222222] bg-[#060606]">
            <div className="px-5 py-4 border-b border-[#222222] flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5]">
                Тіркелген рөлдер тізімі
              </h2>
              <span className="font-mono text-xs text-[#888888] tabular-nums">
                Барлығы: {roles.length}
              </span>
            </div>

            {loading ? (
              <div className="p-6 font-mono text-xs text-[#888888]">Жүктелуде...</div>
            ) : roles.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#888888]">
                Серверде рөлдер табылмады. Жаңа рөл құру үшін жоғарғы батырманы басыңыз.
              </div>
            ) : (
              <div className="divide-y divide-dotted divide-[#222222]">
                {roles.map((r) => (
                  <div
                    key={`${r.roleName}@${r.roleHost}`}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#0B0B0B]"
                  >
                    <div className="space-y-1.5">
                      <div className="font-mono text-sm text-[#F5F5F5]">
                        {r.roleName}
                        <span className="text-[#737373]">@{r.roleHost}</span>
                      </div>
                      <div className="text-xs text-[#888888]">
                        {r.assignedUsers.length === 0 ? (
                          <span>Тағайындалған пайдаланушылар жоқ</span>
                        ) : (
                          <span>
                            Тағайындалған:{' '}
                            {r.assignedUsers
                              .map(
                                (u) =>
                                  `${u.user}@${u.host}${u.withAdminOption ? ' (ADMIN)' : ''}`
                              )
                              .join(', ')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleViewRoleGrants(r)}
                        className="p-2 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#555555]"
                        title="Рөл артықшылықтары"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(r)}
                        className="p-2 border border-[#262626] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#888888]"
                        title="Рөлді жою"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Assign & Default Role Operations */}
          <div className="lg:col-span-5 space-y-6">
            <div className="border border-[#222222] bg-[#070707] p-6 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] pb-3 border-b border-dotted border-[#242424]">
                Рөлді тағайындау / Қайтарып алу
              </h2>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Рөл
                </label>
                <select
                  value={assignForm.roleKey}
                  onChange={(e) => setAssignForm({ ...assignForm, roleKey: e.target.value })}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  {roles.map((r) => (
                    <option
                      key={`${r.roleName}@${r.roleHost}`}
                      value={`${r.roleName}:::${r.roleHost}`}
                    >
                      {r.roleName}@{r.roleHost}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Пайдаланушы
                </label>
                <select
                  value={assignForm.userKey}
                  onChange={(e) => setAssignForm({ ...assignForm, userKey: e.target.value })}
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  {users.map((u) => (
                    <option key={`${u.user}@${u.host}`} value={`${u.user}:::${u.host}`}>
                      {u.user}@{u.host}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#CCCCCC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={assignForm.withAdminOption}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, withAdminOption: e.target.checked })
                  }
                  className="accent-[#F5F5F5]"
                />
                <span>WITH ADMIN OPTION</span>
              </label>

              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={submitting || roles.length === 0}
                  onClick={() => handleAssignOrRevoke('GRANT')}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider hover:bg-white disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Тағайындау</span>
                </button>
                <button
                  type="button"
                  disabled={submitting || roles.length === 0}
                  onClick={() => handleAssignOrRevoke('REVOKE')}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-[#3A3A3A] text-xs uppercase tracking-wider text-[#F5F5F5] hover:border-[#F5F5F5] disabled:opacity-50"
                >
                  <UserMinus className="w-3.5 h-3.5" />
                  <span>Алып тастау</span>
                </button>
              </div>
            </div>

            {/* Set Default Role */}
            <form
              onSubmit={handleSetDefaultRole}
              className="border border-[#222222] bg-[#070707] p-6 space-y-4"
            >
              <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F5F5] pb-3 border-b border-dotted border-[#242424]">
                Әдепкі рөлді орнату (SET DEFAULT ROLE)
              </h2>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Пайдаланушы
                </label>
                <select
                  value={defaultRoleForm.userKey}
                  onChange={(e) =>
                    setDefaultRoleForm({ ...defaultRoleForm, userKey: e.target.value })
                  }
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  {users.map((u) => (
                    <option key={`${u.user}@${u.host}`} value={`${u.user}:::${u.host}`}>
                      {u.user}@{u.host}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                  Режим
                </label>
                <select
                  value={defaultRoleForm.mode}
                  onChange={(e) =>
                    setDefaultRoleForm({
                      ...defaultRoleForm,
                      mode: e.target.value as 'ALL' | 'NONE' | 'SPECIFIC',
                    })
                  }
                  className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                >
                  <option value="ALL">ALL (Барлық тағайындалған рөлдер)</option>
                  <option value="NONE">NONE (Әдепкі рөлсіз)</option>
                  <option value="SPECIFIC">Нақты бір рөл</option>
                </select>
              </div>

              {defaultRoleForm.mode === 'SPECIFIC' && (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
                    Нақты рөл
                  </label>
                  <select
                    value={defaultRoleForm.roleKey}
                    onChange={(e) =>
                      setDefaultRoleForm({ ...defaultRoleForm, roleKey: e.target.value })
                    }
                    className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-xs font-mono text-[#F5F5F5]"
                  >
                    {roles.map((r) => (
                      <option
                        key={`${r.roleName}@${r.roleHost}`}
                        value={`${r.roleName}:::${r.roleHost}`}
                      >
                        {r.roleName}@{r.roleHost}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 border border-[#F5F5F5] text-xs uppercase tracking-wider text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#050505] transition-colors disabled:opacity-50"
              >
                Әдепкі рөлді бекіту
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Create Role Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Жаңа рөл құру"
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Рөл атауы
            </label>
            <input
              type="text"
              required
              value={newRole.roleName}
              onChange={(e) => setNewRole({ ...newRole, roleName: e.target.value })}
              placeholder="app_read_only"
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5]"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Хост
            </label>
            <input
              type="text"
              required
              value={newRole.host}
              onChange={(e) => setNewRole({ ...newRole, host: e.target.value })}
              placeholder="%"
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5]"
            />
          </div>
          <div className="pt-4 border-t border-dotted border-[#262626] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC]"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider"
            >
              {submitting ? 'Құрылуда...' : 'Құру'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Role Grants Modal */}
      <Modal
        open={Boolean(viewGrantsRole)}
        onClose={() => setViewGrantsRole(null)}
        title="Рөл артықшылықтары"
        subtitle={
          viewGrantsRole ? `${viewGrantsRole.roleName}@${viewGrantsRole.roleHost}` : undefined
        }
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-2 font-mono text-xs bg-[#050505] border border-[#242424] p-4">
          {roleGrants.length === 0 ? (
            <p className="text-[#888888]">Артықшылықтар табылмады.</p>
          ) : (
            roleGrants.map((g, idx) => (
              <div key={idx} className="py-1 border-b border-dotted border-[#1E1E1E] last:border-b-0">
                {g}
              </div>
            ))
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteRole}
        loading={submitting}
        title="Рөлді жоюды растау"
        message={
          deleteTarget
            ? `«${deleteTarget.roleName}@${deleteTarget.roleHost}» рөлін жойғыңыз келе ме?`
            : ''
        }
      />
    </div>
  );
};
