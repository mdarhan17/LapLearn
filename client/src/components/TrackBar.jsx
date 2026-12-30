import Doodle from './Doodle.jsx';

// Progress bar that looks like a running track. The runner stands at the percentage.
export default function TrackBar({ percent = 0, label, compact = false }) {
  const value = Math.min(100, Math.max(0, percent));
  const runner = compact ? 30 : 42;
  return (
    <div>
      {label && (
        <div className="mb-1 flex justify-between gap-3 text-sm font-semibold">
          <span>{label}</span>
          <span className="text-soft">{value}%</span>
        </div>
      )}
      <div className="relative" style={{ paddingTop: runner - 8 }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label || 'Progress'}>
        <div className="relative h-5 overflow-hidden rounded-full border border-edge" style={{ background: 'color-mix(in srgb, var(--color-violet) 22%, transparent)' }}>
          <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${value}%`, background: 'linear-gradient(90deg,#4f35e0,#a02be2,#e83e9c,#ff8a2a)', boxShadow: '0 0 18px #e83e9c99' }} />
          {/* lane line */}
          <div className="absolute inset-x-3 top-1/2 h-0 -translate-y-1/2 border-t-2 border-dashed border-white/70" />
          {/* finish line */}
          <div className="absolute inset-y-0 right-2 w-2.5" style={{ background: 'repeating-conic-gradient(#fff 0 25%, #1b1147 0 50%) 0 0 / 6px 6px' }} />
        </div>
        <div className="absolute top-0 transition-[left] duration-700" style={{ left: `calc(${value}% - ${(runner * value) / 100}px)` }}>
          <Doodle name={value === 100 ? 'trophy' : 'lappy'} size={runner} quiet />
        </div>
      </div>
    </div>
  );
}
