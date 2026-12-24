import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export function IconButton({
  icon,
  label,
  onClick,
  active = false,
  disabled = false,
  className = '',
  testId,
  size = 18,
}: {
  icon: IconName;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  testId?: string;
  size?: number;
}) {
  return (
    <button
      type="button"
      className={`icon-btn ${active ? 'is-active' : ''} ${className}`.trim()}
      aria-label={label}
      title={label}
      aria-pressed={active || undefined}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}

export function Button({
  children,
  variant = 'secondary',
  icon,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger'; icon?: IconName }) {
  return (
    <button type="button" className={`btn btn-${variant} ${className}`.trim()} {...rest}>
      {icon ? <Icon name={icon} size={16} /> : null}
      <span>{children}</span>
    </button>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  testId,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  testId?: string;
}) {
  return (
    <label className="field field-inline">
      <span className="field-label">{label}</span>
      <span className="input-suffix-wrap">
        <input
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
          min={min}
          max={max}
          step={step}
          data-testid={testId}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (Number.isFinite(next)) onChange(next);
          }}
        />
        {suffix ? <span className="input-suffix">{suffix}</span> : null}
      </span>
    </label>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  allowTransparent = false,
  testId,
  hexTestId,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  allowTransparent?: boolean;
  testId?: string;
  hexTestId?: string;
}) {
  const isTransparent = value === 'transparent';
  return (
    <div className="field field-color">
      <span className="field-label">{label}</span>
      <div className="color-row">
        <input
          type="color"
          aria-label={`${label} 색상 선택`}
          value={isTransparent ? '#ffffff' : value}
          data-testid={testId}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <input
          type="text"
          className="color-hex"
          aria-label={`${label} HEX 값`}
          data-testid={hexTestId}
          value={value.toUpperCase()}
          spellCheck={false}
          maxLength={11}
          onChange={(e) => {
            const v = e.target.value.trim();
            if (v === 'transparent' && allowTransparent) onChange('transparent');
            else if (/^#[0-9a-fA-F]{6}$/.test(v)) onChange(v.toUpperCase());
          }}
        />
        {allowTransparent ? (
          <button
            type="button"
            className={`chip-text ${isTransparent ? 'is-active' : ''}`}
            onClick={() => onChange(isTransparent ? '#8B6CE8' : 'transparent')}
            title="투명(없음)으로 전환"
          >
            없음
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function RangeField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  display,
  testId,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
  step?: number;
  display?: string;
  testId?: string;
}) {
  return (
    <label className="field field-range">
      <span className="field-label">
        {label}
        <span className="field-value">{display ?? value}</span>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        data-testid={testId}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; title?: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          title={option.title ?? option.label}
          className={value === option.value ? 'is-active' : ''}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
  footer,
  width = 520,
  testId,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  testId?: string;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={{ maxWidth: width }} data-testid={testId}>
        <div className="modal-head">
          <h2>{title}</h2>
          <IconButton icon="x" label="닫기" onClick={onClose} />
        </div>
        <div className="modal-body">{children}</div>
        {footer ? <div className="modal-foot">{footer}</div> : null}
      </div>
    </div>
  );
}
