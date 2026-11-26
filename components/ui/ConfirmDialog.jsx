'use client';

import Modal from './Modal';

export default function ConfirmDialog({
  open,
  title = 'Konfirmasi',
  message,
  confirmLabel = 'Ya, lanjutkan',
  cancelLabel = 'Batal',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title} className="max-w-sm">
      <p className="text-sm leading-6 text-muted">{message}</p>
      <div className="mt-6 flex gap-2">
        <button type="button" className="btn-secondary flex-1" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`${danger ? 'btn-danger' : 'btn-primary'} flex-1`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Memproses...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
