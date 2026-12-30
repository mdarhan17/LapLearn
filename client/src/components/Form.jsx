// One form component for the whole app. Each page only lists its fields:
//   <Form fields={[{ name: 'title', label: 'Title', required: true }]} onSubmit={save} />
// Types: text, email, password, tel, url, number, date, datetime, textarea, select, checkbox, file
import { Eye, EyeOff, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import { toDateInput, toDateTimeInput } from '../utils/format.js';
import { Alert, Button, Modal } from './ui.jsx';

// Prepares the first values, for example dates for the date boxes
function firstValues(fields, initial = {}) {
  return Object.fromEntries(
    fields.map(({ name, type, value }) => {
      let first = initial[name] ?? value ?? (type === 'checkbox' ? false : '');
      if (first && type === 'date') first = toDateInput(first);
      if (first && type === 'datetime') first = toDateTimeInput(first);
      if (Array.isArray(first)) first = first.join(type === 'textarea' ? '\n' : ', ');
      return [name, first];
    })
  );
}

// Changes text into numbers and dates before sending
function prepare(fields, values) {
  const result = {};
  for (const { name, type } of fields) {
    const value = values[name];
    if (type === 'file') {
      if (value) result[name] = value;
    } else if (type === 'number') {
      if (value !== '') result[name] = Number(value);
    } else if (type === 'date' || type === 'datetime') {
      if (value) result[name] = new Date(value).toISOString();
    } else if (type === 'select') {
      if (value !== '') result[name] = value;
    } else result[name] = value;
  }
  // A form with a file box is sent as form data
  if (!fields.some((field) => field.type === 'file')) return result;
  const data = new FormData();
  Object.entries(result).forEach(([key, value]) => data.append(key, value));
  return data;
}

export function Field({ field, value, onChange, error, onFocus, onBlur }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const { label, type = 'text', options, hint, required, accept, rows = 4, name, ...rest } = field;
  delete rest.value;
  delete rest.half;
  delete rest.showIf;
  const shared = { id, name, required, className: 'input', 'aria-invalid': Boolean(error), 'aria-describedby': `${id}-help`, onFocus, onBlur };
  const set = (event) => onChange(event.target.value);

  if (type === 'checkbox') {
    return (
      <label className="flex cursor-pointer items-start gap-3 py-1">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 accent-[#8a2be2]" />
        <span><span className="font-semibold">{label}</span>{hint && <span className="block text-sm text-soft">{hint}</span>}</span>
      </label>
    );
  }

  let control;
  if (type === 'textarea') control = <textarea {...shared} {...rest} rows={rows} value={value} onChange={set} />;
  else if (type === 'select') {
    control = (
      <select {...shared} value={value} onChange={set}>
        <option value="">Choose...</option>
        {options.map((option) => {
          const [key, text] = Array.isArray(option) ? option : [option, option];
          return <option key={key} value={key}>{text}</option>;
        })}
      </select>
    );
  } else if (type === 'file') {
    control = (
      <label htmlFor={id} className="input flex cursor-pointer items-center gap-3 !border-dashed focus-within:!border-violet">
        <Upload size={18} className="shrink-0 text-brand" aria-hidden="true" />
        <span className="truncate">{value ? value.name : 'Choose a file'}</span>
        <input id={id} type="file" accept={accept} required={required} className="sr-only" onChange={(e) => onChange(e.target.files[0] || '')} />
      </label>
    );
  } else if (type === 'password') {
    control = (
      <span className="relative block">
        <input {...shared} {...rest} type={show ? 'text' : 'password'} className="input !pr-12" value={value} onChange={set} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-soft hover:text-brand">
          {show ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </span>
    );
  } else control = <input {...shared} {...rest} type={type === 'datetime' ? 'datetime-local' : type} value={value} onChange={set} />;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label} {!required && <span className="font-normal text-soft">(optional)</span>}
      </label>
      {control}
      <span id={`${id}-help`} className={`mt-1 block text-sm ${error ? 'font-semibold text-[var(--bad)]' : 'text-soft'}`}>{error || hint}</span>
    </div>
  );
}

export default function Form({ fields, initial, onSubmit, submitText = 'Save', onCancel, onFocusField, children }) {
  const [values, setValues] = useState(() => firstValues(fields, initial));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const visible = fields.filter((field) => !field.showIf || field.showIf(values));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setErrors({});
    try {
      await onSubmit(prepare(visible, values), { reset: () => setValues(firstValues(fields, initial)) });
    } catch (error) {
      setErrors(error.fields || {});
      setMessage(error.fields ? 'Please check the marked fields.' : error.message);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={submit} className="grid gap-3.5 sm:grid-cols-2">
      {visible.map((field) => (
        <div key={field.name} className={field.half ? '' : 'sm:col-span-2'}>
          <Field
            field={field}
            value={values[field.name]}
            error={errors[field.name]}
            onChange={(value) => setValues((old) => ({ ...old, [field.name]: value }))}
            onFocus={() => onFocusField?.(field.name)}
            onBlur={() => onFocusField?.('')}
          />
        </div>
      ))}
      <div className="grid gap-3 sm:col-span-2">
        <Alert>{message}</Alert>
        {children}
        <div className="flex flex-wrap justify-end gap-2">
          {onCancel && <Button kind="soft" onClick={onCancel}>Cancel</Button>}
          <button type="submit" className="btn btn-main" disabled={busy}>
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {submitText}
          </button>
        </div>
      </div>
    </form>
  );
}

// A form inside a modal. It closes after a successful save.
export function FormModal({ title, wide, onClose, onSubmit, intro, ...form }) {
  return (
    <Modal title={title} wide={wide} onClose={onClose}>
      {intro}
      <Form {...form} onCancel={onClose} onSubmit={async (values) => { await onSubmit(values); onClose(); }} />
    </Modal>
  );
}
