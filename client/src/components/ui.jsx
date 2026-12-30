// Small reusable parts used on every page
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Search, Star, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext.jsx';
import { useTitle } from '../hooks/useSmall.js';
import { download, imageUrl } from '../services/api.js';
import { fileSize } from '../utils/format.js';
import Doodle from './Doodle.jsx';

// ---------- Buttons ----------
// <Button to="/courses"> makes a link, <Button onClick={...}> makes a button.
export function Button({ kind = 'main', size = '', icon: Icon, to, href, busy, children, className = '', ...rest }) {
  const classes = `btn btn-${kind} ${size && `btn-${size}`} ${!children ? 'btn-icon' : ''} ${className}`;
  const content = (
    <>
      {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : Icon && <Icon size={size === 'sm' ? 16 : 18} aria-hidden="true" />}
      {children}
    </>
  );
  if (to) return <Link to={to} className={classes} {...rest}>{content}</Link>;
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={classes} {...rest}>{content}</a>;
  return <button type="button" className={classes} disabled={busy || rest.disabled} {...rest}>{content}</button>;
}

// ---------- Cards and text ----------
export const Card = ({ children, className = '', glow, as: Tag = 'div', ...rest }) => (
  <Tag className={`glass p-5 ${glow ? 'glow' : ''} ${className}`} style={typeof glow === 'string' ? { '--glow': glow } : undefined} {...rest}>
    {children}
  </Tag>
);

const TONES = {
  good: ['#12a150', 'var(--good)'], bad: ['#e11d48', 'var(--bad)'], warn: ['#ff8a2a', 'var(--warn)'],
  info: ['#8b5cf6', 'var(--brand)'], plain: ['#7a72a0', 'var(--soft)'],
};
export function Badge({ tone = 'info', children }) {
  const [back, text] = TONES[tone];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold" style={{ background: `color-mix(in srgb, ${back} 17%, transparent)`, border: `1px solid color-mix(in srgb, ${back} 42%, transparent)`, color: text }}>
      {children}
    </span>
  );
}

// One place for the colour of every status word
const STATUS = {
  good: ['approved', 'completed', 'published', 'open', 'present', 'graded', 'passed', 'Selected', 'Completed', 'Ongoing', 'live', 'active', 'paid', 'submitted-quiz'],
  bad: ['rejected', 'Rejected', 'cancelled', 'absent', 'overdue', 'late', 'failed', 'revoked', 'inactive', 'expired', 'due'],
  warn: ['pending', 'draft', 'submitted', 'returned', 'changes', 'Shortlisted', 'Applied', 'assigned'],
  plain: ['archived', 'closed', 'past'],
};
export function Status({ value, children }) {
  const tone = Object.keys(STATUS).find((key) => STATUS[key].includes(value)) || 'info';
  const text = children || value;
  return <Badge tone={tone}>{String(text).charAt(0).toUpperCase() + String(text).slice(1)}</Badge>;
}

// Title of a page with its own doodle
export function PageHead({ title, text, doodle = 'lappy', mood, children }) {
  useTitle(title);
  return (
    <header className="mb-6 flex flex-wrap items-end gap-x-4 gap-y-3">
      <Doodle name={doodle} size={84} mood={mood} />
      <div className="min-w-0 flex-1 basis-60">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {text && <p className="mt-1 max-w-2xl text-soft">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Avatar({ user, size = 40, online }) {
  const colors = ['#4f35e0,#e83e9c', '#0891b2,#4f35e0', '#d9480f,#e83e9c', '#0b8a4b,#0891b2', '#9333ea,#4f35e0'];
  const name = user?.name || '?';
  const pick = colors[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length];
  return (
    <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
      {user?.avatar ? (
        <img src={imageUrl(user.avatar)} alt="" className="h-full w-full rounded-full border-2 border-white/80 object-cover" />
      ) : (
        <span className="grid h-full w-full place-items-center rounded-full border-2 border-white/80 font-bold text-white" style={{ background: `linear-gradient(135deg,${pick})`, fontSize: size * 0.38 }} aria-hidden="true">
          {name.split(' ').map((word) => word[0]).slice(0, 2).join('').toUpperCase()}
        </span>
      )}
      {online !== undefined && <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${online ? 'bg-leaf' : 'bg-slate-400'}`} title={online ? 'Online' : 'Offline'} />}
    </span>
  );
}

export function Person({ user, text, size = 40 }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-left">
      <Avatar user={user} size={size} />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{user?.name}</span>
        {text && <span className="block truncate text-sm text-soft">{text}</span>}
      </span>
    </span>
  );
}

// ---------- Loading, empty and error ----------
export function Loading({ text = 'Warming up...' }) {
  return (
    <div className="grid place-items-center gap-2 py-16 text-soft" role="status">
      <svg viewBox="0 0 110 60" width="130" aria-hidden="true">
        <rect x="5" y="5" width="100" height="50" rx="25" fill="none" stroke="var(--hair)" strokeWidth="8" />
        <rect className="spin-lap" x="5" y="5" width="100" height="50" rx="25" fill="none" stroke="url(#lapGradient)" strokeWidth="8" strokeLinecap="round" strokeDasharray="60 176" />
        <defs><linearGradient id="lapGradient"><stop stopColor="#4f35e0" /><stop offset="0.5" stopColor="#e83e9c" /><stop offset="1" stopColor="#ff8a2a" /></linearGradient></defs>
      </svg>
      {text}
    </div>
  );
}

export function Empty({ doodle = 'lappy', title, text, children, heading: Heading = 'h3' }) {
  return (
    <div className="grid justify-items-center gap-2 px-4 py-12 text-center">
      <Doodle name={doodle} size={120} mood="wow" />
      <Heading className="mt-1 text-xl">{title}</Heading>
      {text && <p className="max-w-md text-soft">{text}</p>}
      {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export const ErrorBox = ({ message, onRetry }) => (
  <div className="glass grid justify-items-center gap-3 p-8 text-center" role="alert">
    <Doodle name="cone" size={110} mood="sad" />
    <p className="font-semibold">{message}</p>
    {onRetry && <Button kind="soft" onClick={onRetry}>Try again</Button>}
  </div>
);

// Shows loading, error or the content: <Load state={fetchState}>{(data) => ...}</Load>
export function Load({ state, children }) {
  if (state.data) return children(state.data);
  if (state.error) return <ErrorBox message={state.error} onRetry={state.reload} />;
  return <Loading />;
}

export const Alert = ({ tone = 'bad', children }) =>
  children ? (
    <p role="alert" className="flex items-start gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-semibold" style={{ background: `color-mix(in srgb, ${TONES[tone][0]} 15%, transparent)`, color: TONES[tone][1] }}>
      <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  ) : null;

// ---------- Search, tabs and pages ----------
export function SearchBox({ value, onChange, placeholder = 'Search' }) {
  return (
    <label className="relative block min-w-0 flex-1 basis-56">
      <span className="sr-only">{placeholder}</span>
      <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-soft" aria-hidden="true" />
      <input type="search" className="input !pl-10" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

export function Select({ label, value, onChange, options, className = 'w-auto' }) {
  return (
    <select aria-label={label} className={`input ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((option) => {
        const [key, text] = Array.isArray(option) ? option : [option, option];
        return <option key={key} value={key}>{text}</option>;
      })}
    </select>
  );
}

export function Chips({ value, onChange, options, label }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`btn btn-sm ${value === key ? 'btn-main' : 'btn-soft'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Pages">
      <Button kind="soft" size="sm" icon={ChevronLeft} aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} />
      <span className="text-sm font-semibold">Page {page} of {pages}</span>
      <Button kind="soft" size="sm" icon={ChevronRight} aria-label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)} />
    </nav>
  );
}

// columns: [['Title', (row) => cell], ...]
export function Table({ columns, rows, empty }) {
  if (!rows.length) return empty || <Empty title="Nothing here yet" />;
  return (
    <div className="overflow-x-auto">
      <table className="stack-table w-full text-left">
        <thead>
          <tr className="text-sm text-soft">{columns.map(([title]) => <th key={title} scope="col" className="px-3 py-2.5 font-semibold">{title}</th>)}</tr>
        </thead>
        <tbody className="row-line">
          {rows.map((row, index) => (
            <tr key={row._id || index} className="transition-colors hover:bg-violet/10">
              {columns.map(([title, render]) => <td key={title} data-label={title} className="py-3 align-middle md:px-3">{render(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- Stars ----------
export function Stars({ value = 0, count, size = 16 }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={count === 0 ? 'No ratings yet' : `Rated ${value} of 5`}>
      <Star size={size} className="fill-orange text-orange" aria-hidden="true" />
      {count === 0 ? <span className="text-soft">New</span> : <><strong>{value}</strong>{count !== undefined && <span className="text-soft">({count})</span>}</>}
    </span>
  );
}

export function StarInput({ value, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} stars`} onClick={() => onChange(n)} className="transition-transform hover:scale-125">
          <Star size={32} className={n <= value ? 'fill-orange text-orange' : 'text-soft'} />
        </button>
      ))}
    </div>
  );
}

// ---------- Files ----------
// A download button for a private file
export function FileLink({ file, label }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!file) return null;
  const open = async () => {
    setBusy(true);
    try {
      await download(`/files/${file._id || file}`, file.originalName);
    } catch (error) {
      toast.error(error.message);
    }
    setBusy(false);
  };
  return (
    <button type="button" onClick={open} disabled={busy} className="btn btn-soft btn-sm max-w-full">
      <Download size={16} aria-hidden="true" />
      <span className="truncate">{label || file.originalName}</span>
      {file.size > 0 && <span className="text-xs text-soft">{fileSize(file.size)}</span>}
    </button>
  );
}

// ---------- Modal ----------
// Uses the browser <dialog>, which keeps the keyboard inside and closes with Escape.
export function Modal({ title, children, onClose, wide }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} aria-label={title} className={`modal glass glass-strong m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-y-auto p-5 sm:p-7 ${wide ? 'max-w-3xl' : 'max-w-xl'}`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-2xl">{title}</h2>
        <Button kind="ghost" size="sm" icon={X} aria-label="Close" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}

// Asks before an important action. onConfirm may be async.
export function Confirm({ title, text, action = 'Delete', kind = 'bad', onConfirm, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async () => {
    setBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <Modal title={title} onClose={onClose}>
      <p className="mb-4 text-soft">{text}</p>
      <Alert>{error}</Alert>
      <div className="mt-5 flex justify-end gap-2">
        <Button kind="soft" onClick={onClose}>Go back</Button>
        <Button kind={kind} busy={busy} onClick={run}>{action}</Button>
      </div>
    </Modal>
  );
}
