import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search, Pencil } from 'lucide-react';
import { api } from '../../services/api';
import type { SystemVariable } from '../../types/mysql';
import { VARIABLE_DESCRIPTIONS_KZ } from '../../utils/kazakhConstants';
import { Modal } from '../common/Modal';

interface VariablesModuleProps {
  onToast: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const VariablesModule: React.FC<VariablesModuleProps> = ({ onToast }) => {
  const [scope, setScope] = useState<'GLOBAL' | 'SESSION'>('GLOBAL');
  const [variables, setVariables] = useState<SystemVariable[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [editVar, setEditVar] = useState<SystemVariable | null>(null);
  const [editValue, setEditValue] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchVariables = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listVariables(scope);
      setVariables(res.variables);
    } catch (err) {
      onToast(
        'error',
        'Айнымалыларды жүктеу қатесі',
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setLoading(false);
    }
  }, [onToast, scope]);

  useEffect(() => {
    fetchVariables();
  }, [fetchVariables]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return variables;
    return variables.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.value.toLowerCase().includes(q) ||
        (VARIABLE_DESCRIPTIONS_KZ[v.name]?.toLowerCase().includes(q) ?? false)
    );
  }, [variables, search]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVar) return;
    setSaving(true);
    try {
      const res = await api.updateVariable({
        scope,
        name: editVar.name,
        value: editValue,
      });
      onToast('success', 'Жаңартылды', res.message);
      setEditVar(null);
      await fetchVariables();
    } catch (err) {
      onToast('error', 'Өзгерту қатесі', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-dotted border-[#262626]">
        <div>
          <h1 className="text-lg sm:text-xl font-medium uppercase tracking-[0.12em] text-[#F5F5F5]">
            Жүйелік айнымалылар
          </h1>
          <p className="text-xs text-[#888888] mt-1.5">
            MySQL серверінің GLOBAL және SESSION деңгейіндегі конфигурациялық айнымалыларын қарау және өзгерту.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchVariables}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] self-start whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Жаңарту</span>
        </button>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#666666] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Айнымалы атауы немесе мәні бойынша іздеу..."
            className="w-full bg-[#070707] border border-[#262626] pl-10 pr-4 py-2 text-xs text-[#F5F5F5] placeholder-[#666666] focus:outline-none focus:border-[#F5F5F5]"
          />
        </div>

        <div className="flex items-center gap-1 border border-[#262626] p-1 bg-[#070707] self-start">
          {(
            [
              ['GLOBAL', 'Жаһандық (GLOBAL)'],
              ['SESSION', 'Сессиялық (SESSION)'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setScope(key)}
              className={`px-3.5 py-1.5 text-[11px] uppercase tracking-wider transition-colors whitespace-nowrap ${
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

      <div className="text-[11px] font-mono text-[#888888] tabular-nums">
        Көрсетілген айнымалылар саны: {filtered.length} / {variables.length}
      </div>

      <div className="border border-[#222222] bg-[#060606] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#222222] text-[11px] uppercase tracking-wider text-[#888888]">
              <th className="py-3.5 px-4 font-medium">Айнымалы атауы</th>
              <th className="py-3.5 px-4 font-medium">Ағымдағы мәні</th>
              <th className="py-3.5 px-4 font-medium">Сипаттамасы</th>
              <th className="py-3.5 px-4 font-medium text-right">Өзгерту</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-dotted divide-[#1E1E1E] text-xs">
            {loading ? (
              <tr>
                <td colSpan={4} className="py-6 px-4 font-mono text-[#888888]">
                  Жүйелік айнымалылар жүктелуде...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 px-4 text-center text-[#888888]">
                  Сәйкес жүйелік айнымалы табылмады.
                </td>
              </tr>
            ) : (
              filtered.slice(0, 200).map((v) => (
                <tr key={v.name} className="hover:bg-[#0C0C0C]">
                  <td className="py-3 px-4 font-mono text-[#F5F5F5] whitespace-nowrap">
                    {v.name}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#CCCCCC] max-w-xs truncate tabular-nums">
                    {v.value || '—'}
                  </td>
                  <td className="py-3 px-4 text-[#888888] max-w-md">
                    {VARIABLE_DESCRIPTIONS_KZ[v.name] || 'Серверлік конфигурация параметрі'}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setEditVar(v);
                        setEditValue(v.value);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#2E2E2E] text-[11px] uppercase tracking-wider text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#F5F5F5]"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Өңдеу</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        open={Boolean(editVar)}
        onClose={() => setEditVar(null)}
        title="Жүйелік айнымалыны өзгерту"
        subtitle={editVar ? `${scope}: ${editVar.name}` : undefined}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {editVar && VARIABLE_DESCRIPTIONS_KZ[editVar.name] && (
            <p className="text-xs text-[#A3A3A3] leading-relaxed">
              {VARIABLE_DESCRIPTIONS_KZ[editVar.name]}
            </p>
          )}
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#888888] mb-1.5">
              Жаңа мәні
            </label>
            <input
              type="text"
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className="w-full bg-[#050505] border border-[#2E2E2E] px-3 py-2 text-sm font-mono text-[#F5F5F5] focus:outline-none focus:border-[#F5F5F5]"
            />
          </div>
          <p className="text-[11px] text-[#737373]">
            Ескерту: Тек динамикалық айнымалыларды ғана орындау уақытында өзгертуге болады.
          </p>
          <div className="pt-4 border-t border-dotted border-[#262626] flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setEditVar(null)}
              className="px-4 py-2 border border-[#2E2E2E] text-xs uppercase tracking-wider text-[#CCCCCC]"
            >
              Бас тарту
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-[#F5F5F5] text-[#050505] text-xs font-semibold uppercase tracking-wider"
            >
              {saving ? 'Сақталуда...' : 'Орындау'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
