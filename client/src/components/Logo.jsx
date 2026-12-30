import brand from '../config/brand.js';

// The drawing comes from brand.config.json, so the logo can be changed in one place.
export function LogoMark({ size = 40 }) {
  const { viewBox, paths, runner } = brand.logo;
  return (
    <svg viewBox={viewBox} width={size} height={size} fill="none" aria-hidden="true" className="shrink-0">
      {paths.map((lane) => (
        <path key={lane.d + lane.width} d={lane.d} stroke={lane.color} strokeWidth={lane.width} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      <circle cx={runner.cx} cy={runner.cy} r={runner.r} fill={runner.color} />
    </svg>
  );
}

export default function Logo({ size = 40 }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size} />
      <span className="font-display text-2xl font-extrabold tracking-tight">{brand.name}</span>
    </span>
  );
}

// Uses the same drawing as the icon of the browser tab.
export function setFavicon() {
  const { viewBox, paths, runner } = brand.logo;
  const lanes = paths.map((p) => `<path d="${p.d}" stroke="${p.color}" stroke-width="${p.width}" stroke-linecap="round" fill="none"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${lanes}<circle cx="${runner.cx}" cy="${runner.cy}" r="${runner.r}" fill="${runner.color}"/></svg>`;
  const link = Object.assign(document.createElement('link'), { rel: 'icon', type: 'image/svg+xml', href: `data:image/svg+xml,${encodeURIComponent(svg)}` });
  document.head.append(link);
}
