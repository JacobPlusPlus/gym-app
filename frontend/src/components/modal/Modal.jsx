import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import './Modal.css';

/*
  Wspólny stos otwartych modali: Escape zamyka tylko ten na wierzchu,
  a blokada scrolla jest zliczana, więc kolejność zamykania nie psuje stylów <body>.
*/
const modalStack = [];
let scrollLocks = 0;
let savedBodyStyle = null;

const lockScroll = () => {
  scrollLocks += 1;
  if (scrollLocks > 1) return;

  const { overflow, paddingRight } = document.body.style;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;

  savedBodyStyle = { overflow, paddingRight };
  document.body.style.overflow = 'hidden';
  if (scrollbar > 0) document.body.style.paddingRight = `${scrollbar}px`;
};

const unlockScroll = () => {
  scrollLocks = Math.max(0, scrollLocks - 1);
  if (scrollLocks > 0 || !savedBodyStyle) return;

  document.body.style.overflow = savedBodyStyle.overflow;
  document.body.style.paddingRight = savedBodyStyle.paddingRight;
  savedBodyStyle = null;
};

/* Blokada scrolla, Escape i obsługa fokusu (focus na dialog po otwarciu, powrót na opener po zamknięciu). */
const useModalBehavior = (active, onClose, dialogRef) => {
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!active) return undefined;

    const token = {};
    const opener = document.activeElement;

    modalStack.push(token);
    lockScroll();
    dialogRef.current?.focus();

    const onKey = (e) => {
      if (modalStack[modalStack.length - 1] !== token) return;

      if (e.key === 'Escape') {
        closeRef.current?.();
        return;
      }

      if (e.key !== 'Tab') return;

      const focusable = Array.from(
        dialogRef.current?.querySelectorAll(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (!first) {
        e.preventDefault();
        dialogRef.current?.focus();
      } else if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      const index = modalStack.indexOf(token);
      if (index > -1) modalStack.splice(index, 1);
      unlockScroll();
      opener?.focus?.();
    };
  }, [active, dialogRef]);
};

/*
  Props:
- open        (domyślnie true) – gdy false, nic nie renderuje
- onClose     – tło, przycisk × i Escape
- labelledBy  – id elementu z tytułem (aria-labelledby); alternatywnie ariaLabel
- sidebar     – lewa kolumna (opcjonalna)
- header      – lewa część paska nad treścią, obok przycisku × (np. zakładki)
- children    – przewijana treść
- footer      – opcjonalna stopka (na mobile przyklejona do dołu)
- zIndex      – opcjonalnie; bez niego obowiązuje z-index z globalnego .modal-overlay
- className   – dodatkowa klasa na kontenerze .modal
- closeLabel  – aria-label przycisku ×
*/
const Modal = ({
  open = true,
  onClose,
  labelledBy,
  ariaLabel,
  sidebar,
  header,
  footer,
  children,
  zIndex,
  className = '',
  closeLabel = 'Close',
}) => {
  const dialogRef = useRef(null);

  useModalBehavior(open, onClose, dialogRef);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-overlay"
      style={zIndex != null ? { zIndex } : undefined}
      onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <section
        ref={dialogRef}
        tabIndex={-1}
        className={`modal mdl-modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : ariaLabel}
        onClick={(e) => e.stopPropagation()}
      >
        {sidebar && <aside className="mdl-side">{sidebar}</aside>}

        <div className="mdl-main">
          <div className="mdl-header">
            <div className="mdl-header-slot">{header}</div>

            <button type="button" className="mdl-close" onClick={onClose} aria-label={closeLabel}>
              ×
            </button>
          </div>

          <div className="mdl-body">{children}</div>

          {footer && <div className="mdl-footer">{footer}</div>}
        </div>
      </section>
    </div>,
    document.body,
  );
};

export default Modal;
