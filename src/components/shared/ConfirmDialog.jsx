import { useEffect } from 'react';

export default function ConfirmDialog({
  title,
  message,
  confirmText = 'Xác nhận',
  busy = false,
  onCancel,
  onConfirm,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [busy, onCancel]);

  return (
    <div
      className="role-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel();
      }}
    >
      <section
        className="role-modal confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-message"
      >
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-message">{message}</p>
        <div className="role-modal-actions">
          <button type="button" className="btn-outline-custom" onClick={onCancel} disabled={busy}>
            Hủy
          </button>
          <button type="button" className="confirm-danger-button" onClick={onConfirm} disabled={busy}>
            {busy ? 'Đang xử lý…' : confirmText}
          </button>
        </div>
      </section>
    </div>
  );
}
