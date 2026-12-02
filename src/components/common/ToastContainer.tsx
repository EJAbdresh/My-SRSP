import React from 'react';
import { Check, AlertTriangle, Info, X } from 'lucide-react';
import type { ToastItem } from '../../types/mysql';

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success' ? Check : toast.type === 'error' ? AlertTriangle : Info;
        const borderClass =
          toast.type === 'error'
            ? 'border-[#666666] bg-[#101010]'
            : 'border-[#2E2E2E] bg-[#0A0A0A]';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 border ${borderClass} text-[#F5F5F5] shadow-xl`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0 text-[#F5F5F5]" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider">{toast.title}</p>
              {toast.message && (
                <p className="text-xs text-[#A3A3A3] mt-1 leading-relaxed break-words">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-[#888888] hover:text-[#F5F5F5] p-0.5"
              aria-label="Хабарламаны жабу"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
