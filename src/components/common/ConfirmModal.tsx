import React from 'react';
import { Modal } from './Modal';

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Растау және жою',
  cancelLabel = 'Бас тарту',
  loading = false,
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-[#CCCCCC] leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-3 pt-4 border-t border-dotted border-[#262626]">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 text-xs uppercase tracking-wider border border-[#2E2E2E] text-[#CCCCCC] hover:text-[#F5F5F5] hover:border-[#555555] transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 text-xs uppercase tracking-wider bg-[#F5F5F5] text-[#050505] font-semibold hover:bg-white transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {loading ? 'Орындалуда...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
