import { useEffect, useId, useRef } from 'react';
import { t } from '../i18n';
import { Icon } from './Icon';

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
      className={`modal modal-${variant}`}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // backdrop click
      }}
    >
      <div className="modal-inner">
        <header className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label={t('app.close')}>
            <Icon name="close" size={20} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </dialog>
  );
}
