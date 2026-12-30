// The running track on the home page. Click a stop and Lappy runs to it.
import { useEffect, useRef, useState } from 'react';
import Doodle from './Doodle.jsx';

const STOPS = [
  ['Pick a course', 'Choose a topic and a batch that fits your timetable.', 'book'],
  ['Learn lap by lap', 'Each module is a lap with short lessons and notes.', 'pencil'],
  ['Join live classes', 'Meet your trainer on Google Meet or Zoom.', 'clock'],
  ['Ask anything', 'Chat one-to-one with your trainer in real time.', 'chat'],
  ['Show your work', 'Submit assignments and get marks with feedback.', 'bulb'],
  ['Take the quiz', 'Beat the timer and review your answers.', 'rocket'],
  ['Work as an intern', 'Real tasks, work logs and a mentor who reviews them.', 'bag'],
  ['Cross the finish line', 'Get a certificate that anyone can verify with a QR code.', 'trophy'],
];

// Middle line of the track: a rectangle with round ends
const TRACK = 'M190 60 H430 A140 140 0 0 1 430 340 H190 A140 140 0 0 1 190 60 Z';
const LANES = [['#4f35e0', 88], ['#8a2be2', 68], ['#e83e9c', 46], ['#ff8a2a', 24]];

export default function HeroTrack() {
  const path = useRef(null);
  const runner = useRef(null);
  const place = useRef(0); // where Lappy is, in laps. 1.5 means one and a half rounds.
  const [stop, setStop] = useState(0);
  const [running, setRunning] = useState(false);
  const [auto, setAuto] = useState(true);
  const [spots, setSpots] = useState([]);

  const movePlace = (value) => {
    place.current = value;
    const total = path.current.getTotalLength();
    const { x, y } = path.current.getPointAtLength((((value % 1) + 1) % 1) * total);
    if (runner.current) Object.assign(runner.current.style, { left: `${x / 6.2}%`, top: `${y / 4}%` });
  };

  useEffect(() => {
    const total = path.current.getTotalLength();
    setSpots(STOPS.map((_, i) => path.current.getPointAtLength((i / STOPS.length) * total)));
    movePlace(0);
  }, []);

  // Runs forward along the track to the chosen stop
  useEffect(() => {
    const from = place.current;
    const distance = (((stop / STOPS.length - from) % 1) + 1) % 1;
    if (distance < 0.001) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return void movePlace(from + distance);
    const time = 700 + distance * 2600;
    const start = performance.now();
    let frame;
    setRunning(true);
    const step = (now) => {
      const part = Math.min(1, (now - start) / time);
      const smooth = part < 0.5 ? 2 * part * part : 1 - (-2 * part + 2) ** 2 / 2;
      movePlace(from + distance * smooth);
      if (part < 1) frame = requestAnimationFrame(step);
      else setRunning(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [stop]);

  // Lappy starts alone, until the visitor takes over.
  useEffect(() => {
    if (!auto || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => setStop((old) => (old + 1) % STOPS.length), 4200);
    return () => clearInterval(timer);
  }, [auto]);

  const [title, text, doodle] = STOPS[stop];
  return (
    <div className="relative mx-auto w-full max-w-[620px]" style={{ aspectRatio: '620 / 400' }}>
      <svg viewBox="0 0 620 400" className="h-full w-full overflow-visible" fill="none" aria-hidden="true" style={{ filter: 'drop-shadow(0 18px 30px rgb(138 43 226 / 0.45))' }}>
        {LANES.map(([color, width]) => <path key={color} d={TRACK} stroke={color} strokeWidth={width} />)}
        <path d={TRACK} stroke="#fff" strokeOpacity="0.75" strokeWidth="2.500" strokeDasharray="13 11" />
        <path ref={path} d={TRACK} />
        <rect x="181" y="16" width="13" height="88" fill="url(#flag)" />
        <defs><pattern id="flag" width="13" height="13" patternUnits="userSpaceOnUse"><rect width="13" height="13" fill="#fff" /><rect width="6.500" height="6.500" fill="#1b1147" /><rect x="6.500" y="6.500" width="6.500" height="6.500" fill="#1b1147" /></pattern></defs>
      </svg>

      {spots.map((spot, i) => (
        <button
          key={STOPS[i][0]}
          type="button"
          onClick={() => { setAuto(false); setStop(i); }}
          aria-label={`Lap ${i + 1}: ${STOPS[i][0]}`}
          aria-pressed={stop === i}
          className={`absolute grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white font-display text-base font-bold transition-transform hover:scale-125 sm:h-10 sm:w-10 sm:text-lg ${stop === i ? 'bg-[#1b1147] text-white shadow-[0_0_24px_#fff]' : 'bg-white text-[#1b1147]'}`}
          style={{ left: `${spot.x / 6.2}%`, top: `${spot.y / 4}%` }}
        >
          {i + 1}
        </button>
      ))}

      <div ref={runner} className="pointer-events-none absolute z-10 w-[15%] -translate-x-1/2 -translate-y-[96%] [--line:#1b1147] [&_svg]:h-auto [&_svg]:w-full [&>span]:!h-auto [&>span]:!w-full">
        <Doodle name="lappy" size={90} running={running} mood={running ? 'smile' : 'happy'} quiet />
      </div>

      {/* Middle of the track */}
      <div className="absolute left-1/2 top-1/2 grid w-[51%] -translate-x-1/2 -translate-y-1/2 justify-items-center text-center" aria-live="polite">
        <div key={stop} className="pop grid justify-items-center">
          <Doodle name={doodle} size={64} className="max-sm:hidden" />
          <strong className="font-display text-[clamp(1rem,4.2vw,1.55rem)] leading-tight">{title}</strong>
          <span className="mt-0.5 text-[clamp(0.72rem,2.9vw,0.95rem)] leading-snug text-soft">{text}</span>
        </div>
      </div>
    </div>
  );
}
