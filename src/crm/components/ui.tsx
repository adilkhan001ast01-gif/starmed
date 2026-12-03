import { type FormEvent, type ReactNode, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`crm-card ${className}`.trim()}>{children}</section>;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Поиск',
  ariaLabel = 'Поиск',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <label className="crm-search-field">
      <Search aria-hidden="true" />
      <input
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}

const statusTone = (status: string) => {
  const normalized = status.toLowerCase();
  if (/заверш|приш[её]л|актив|подтверж|выполн/.test(normalized)) return 'success';
  if (/отмен|отказ|просроч|неяв|заблок/.test(normalized)) return 'danger';
  if (/нов|заплан|ожида|работ|связал/.test(normalized)) return 'violet';
  return 'neutral';
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`crm-status crm-status--${statusTone(status)}`}>{status}</span>;
}

export function PageHeading({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="crm-page-heading">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Modal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  size = 'medium',
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'small' | 'medium' | 'large';
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.body.classList.add('crm-modal-open');
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('crm-modal-open');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  return (
    <div className="crm-modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`crm-modal crm-modal--${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="crm-modal__header">
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="crm-icon-button" onClick={onClose} aria-label="Закрыть">
            <X />
          </button>
        </header>
        <div className="crm-modal__body">{children}</div>
        {footer && <footer className="crm-modal__footer">{footer}</footer>}
      </section>
    </div>
  );
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Удалить',
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel} size="small">
      <p className="crm-confirm-copy">{message}</p>
      <div className="crm-confirm-actions">
        <button type="button" className="crm-button crm-button--ghost" onClick={onCancel}>Отмена</button>
        <button type="button" className="crm-button crm-button--danger" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}

export function FormShell({ children, onSubmit, id }: { children: ReactNode; onSubmit: (event: FormEvent<HTMLFormElement>) => void; id?: string }) {
  return <form id={id} className="crm-form" onSubmit={onSubmit}>{children}</form>;
}

export function Field({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return <label className={`crm-field${wide ? ' crm-field--wide' : ''}`}><span>{label}</span>{children}</label>;
}

export function Pagination({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  return (
    <nav className="crm-pagination" aria-label="Пагинация">
      <button type="button" onClick={() => onChange(page - 1)} disabled={page === 1} aria-label="Предыдущая страница"><ChevronLeft /></button>
      {Array.from({ length: pages }, (_, index) => index + 1).map((item) => (
        <button type="button" key={item} className={item === page ? 'is-active' : ''} onClick={() => onChange(item)}>{item}</button>
      ))}
      <button type="button" onClick={() => onChange(page + 1)} disabled={page === pages} aria-label="Следующая страница"><ChevronRight /></button>
    </nav>
  );
}

export function EmptyState({ title, text }: { title: string; text: string }) {
  return <div className="crm-empty"><strong>{title}</strong><span>{text}</span></div>;
}
