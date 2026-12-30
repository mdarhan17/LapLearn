// Colourful glowing background with track lanes and small scribbles that spin on hover.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const BLOBS = [
  ['#7c4dff', '55vw', '-14vw', '-16vh', '0s'],
  ['#ff7ac0', '46vw', '62vw', '-10vh', '-7s'],
  ['#ff9d4d', '42vw', '68vw', '58vh', '-13s'],
  ['#35d4f5', '44vw', '-8vw', '62vh', '-19s'],
];

const SCRIBBLES = [
  ['6%', '30%', '#ff8a2a', 'M12 2 L14.500 9 L22 9.500 L16 14 L18 21.500 L12 17 L6 21.500 L8 14 L2 9.500 L9.500 9 Z'],
  ['93%', '24%', '#16bfe8', 'M3 12 q3 -8 6 0 t6 0 t6 0'],
  ['88%', '76%', '#e83e9c', 'M12 3 C4 3 4 14 12 14 C18 14 18 7 13 7 C9 7 9 11 12 11'],
  ['3%', '72%', '#12a150', 'M4 4 L20 20 M20 4 L4 20'],
  ['50%', '93%', '#8b5cf6', 'M12 3 A9 9 0 1 0 12.100 3 M12 8 A4 4 0 1 0 12.100 8'],
  ['97%', '50%', '#e83e9c', 'M3 17 L9 6 L14 17 L21 6'],
];

export default function Backdrop() {
  const inApp = useLocation().pathname.startsWith('/app'); // the app is calmer: no scribbles behind the text
  // Tells each .glow element where the mouse is, for the moving light.
  useEffect(() => {
    const move = (event) => {
      const target = event.target.closest?.('.glow');
      if (!target) return;
      const box = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${event.clientX - box.left}px`);
      target.style.setProperty('--my', `${event.clientY - box.top}px`);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => window.removeEventListener('pointermove', move);
  }, []);

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {BLOBS.map(([color, size, left, top, delay]) => (
        <div key={color} className="blob opacity-55 dark:opacity-40" style={{ width: size, height: size, left, top, animationDelay: delay, background: `radial-gradient(circle, ${color}, transparent 68%)` }} />
      ))}
      <svg className="absolute inset-0 h-full w-full opacity-50 dark:opacity-25" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" fill="none">
        {[0, 16, 32, 48].map((gap, i) => (
          <path key={gap} d={`M-60 ${640 + gap} C 260 ${520 + gap}, 420 ${860 + gap}, 760 ${650 + gap} S 1120 ${260 + gap}, 1300 ${330 + gap}`} stroke={['#8b5cf6', '#e83e9c', '#ff8a2a', '#16bfe8'][i]} strokeOpacity="0.4" strokeWidth="3" />
        ))}
      </svg>
      {!inApp && SCRIBBLES.map(([left, top, color, d]) => (
        <svg key={d} viewBox="0 0 24 24" className="absolute hidden h-7 w-7 xl:block" style={{ left, top }}>
          <path className="scribble" d={d} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ))}
    </div>
  );
}
