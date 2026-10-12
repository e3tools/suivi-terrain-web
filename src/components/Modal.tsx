import { useEffect, useId, useRef } from 'react';
import { t } from '../i18n';

/**
 * Native <dialog> (focus trap, Escape, inert background). `variant="drawer"` slides in from the right.
 */
export function Modal({
  title,
  onClose,
  children,
  variant = 'dialog',
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  variant?: 'dialog' | 'drawer';
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`app-dialog ${variant === 'drawer' ? 'app-drawer' : ''}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
    >
      <div className="d-flex flex-column h-100">
        <header className="d-flex align-items-center justify-content-between gap-3 border-bottom px-4 py-3">
          <h2 id={titleId} className="h5 mb-0">
            {title}
          </h2>
          <button type="button" className="btn-close" onClick={onClose} aria-label={t('app.close')} />
        </header>
        <div className="p-4 overflow-auto flex-grow-1">{children}</div>
      </div>
    </dialog>
  );
}
