import { CheckCircle2, XCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
export const useToast = () => useContext(ToastContext);

// Small messages in the corner: toast.success('Saved') and toast.error('...')
export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const add = useCallback((tone, text) => {
    const id = Math.random();
    setList((old) => [...old.slice(-3), { id, tone, text }]);
    setTimeout(() => setList((old) => old.filter((item) => item.id !== id)), 4500);
  }, []);
  const toast = useMemo(() => ({ success: (text) => add('good', text), error: (text) => add('bad', text) }), [add]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed inset-x-3 top-3 z-[90] grid justify-items-center gap-2 sm:left-auto sm:right-5 sm:top-5 sm:justify-items-end" aria-live="polite">
        {list.map(({ id, tone, text }) => (
          <div key={id} className="pop glass glass-strong flex max-w-sm items-center gap-2.5 !rounded-2xl px-4 py-3 font-semibold" style={{ boxShadow: `0 12px 34px -12px ${tone === 'good' ? '#12a150' : '#e11d48'}` }}>
            {tone === 'good' ? <CheckCircle2 className="shrink-0 text-[var(--good)]" size={21} /> : <XCircle className="shrink-0 text-[var(--bad)]" size={21} />}
            {text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
