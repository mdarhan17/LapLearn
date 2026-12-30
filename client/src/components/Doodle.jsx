// Original cartoon characters. Their eyes follow the mouse, they wave on hover,
// and they jump and talk when you click them.
// Use: <Doodle name="lappy" size={120} mood="happy" />
import { useEffect, useMemo, useRef, useState } from 'react';

const INK = '#1b1147'; // eyes and mouth
const line = { stroke: 'var(--line)', strokeWidth: 3.4, strokeLinecap: 'round', strokeLinejoin: 'round' };

// Each character: body = drawing, eyes = [left x, right x, y], mouth = [x, y], say = sentences
const CHARACTERS = {
  lappy: {
    eyes: [47, 73, 46], mouth: [60, 60],
    say: ['Ready for the next lap?', 'I run on 100% battery and chai.', 'Small steps, fast laps!', 'You click, I jump.'],
    body: (
      <>
        <rect x="24" y="22" width="72" height="52" rx="12" fill="#7c5cff" {...line} />
        <rect x="31" y="32" width="58" height="36" rx="7" fill="#e9e4ff" />
        <path d="M24 32 Q24 22 36 22 H84 Q96 22 96 32 Z" fill="#ff8a2a" {...line} />
        <path d="M95 26 l9 -5 M95 29 l10 3" fill="none" {...line} />
        <path d="M18 76 H102 L96 88 Q95 91 91 91 H29 Q25 91 24 88 Z" fill="#c9bdff" {...line} />
        <path d="M50 81 H70" fill="none" {...line} strokeWidth="2.6" />
      </>
    ),
  },
  book: {
    eyes: [46, 74, 52], mouth: [60, 66],
    say: ['Open me, I do not bite.', 'One page is better than no page.', 'I love highlighters.'],
    body: (
      <>
        <path d="M60 32 Q44 22 20 28 V82 Q44 76 60 86 Z" fill="#ff7ac0" {...line} />
        <path d="M60 32 Q76 22 100 28 V82 Q76 76 60 86 Z" fill="#ffa3d4" {...line} />
        <path d="M27 36 Q42 33 54 39 M66 39 Q78 33 93 36" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        <path d="M82 27 V44 l5 -5 l5 5 V28" fill="#ffc93c" {...line} strokeWidth="2.6" />
      </>
    ),
  },
  pencil: {
    eyes: [50, 70, 52], mouth: [60, 66],
    say: ['I am sharp today!', 'Mistakes? I have an eraser.', 'Write it down, then try it.'],
    body: (
      <>
        <path d="M42 34 L60 8 L78 34 Z" fill="#ffe2b8" {...line} />
        <path d="M54 17 L60 8 L66 17 Z" fill={INK} />
        <path d="M42 34 H78 V80 H42 Z" fill="#ffc93c" {...line} />
        <path d="M42 34 q6 7 12 0 q6 7 12 0 q6 7 12 0" fill="#ffe2b8" {...line} strokeWidth="2.6" />
        <rect x="42" y="78" width="36" height="7" fill="#c9bdff" {...line} strokeWidth="2.8" />
        <path d="M42 85 H78 V90 Q78 96 71 96 H49 Q42 96 42 90 Z" fill="#ff7ac0" {...line} />
      </>
    ),
  },
  clock: {
    eyes: [48, 72, 52], mouth: [60, 66],
    say: ['Tick tock, small lap now?', '25 minutes is enough to start.', 'I am never late.'],
    body: (
      <>
        <path d="M32 30 L24 21 M88 30 L96 21 M60 20 V13 M53 12 H67" fill="none" {...line} strokeWidth="5" />
        <circle cx="60" cy="56" r="36" fill="#5fdcf7" {...line} />
        <circle cx="60" cy="56" r="28" fill="#eafcff" />
        <path d="M60 30 V34 M60 78 V82 M34 56 H38 M82 56 H86" fill="none" {...line} strokeWidth="2.8" />
      </>
    ),
  },
  trophy: {
    eyes: [49, 71, 42], mouth: [60, 56],
    say: ['You + effort = me.', 'Save a shelf for me!', 'Finish line is that way.'],
    body: (
      <>
        <path d="M34 30 H22 Q20 54 40 56 M86 30 H98 Q100 54 80 56" fill="none" {...line} strokeWidth="5" />
        <path d="M32 22 H88 Q88 72 60 74 Q32 72 32 22 Z" fill="#ffc93c" {...line} />
        <path d="M40 30 Q41 46 47 56" fill="none" stroke="#fff3c4" strokeWidth="4" strokeLinecap="round" />
        <path d="M54 74 H66 V83 H54 Z" fill="#ffb020" {...line} />
        <rect x="40" y="82" width="40" height="11" rx="4" fill="#8b5cf6" {...line} />
      </>
    ),
  },
  bulb: {
    eyes: [49, 71, 48], mouth: [60, 62],
    say: ['Ping! New idea.', 'Ask one more question.', 'I glow when you think.'],
    body: (
      <>
        <path d="M60 4 V10 M24 18 l5 5 M96 18 l-5 5 M12 48 h7 M108 48 h-7" fill="none" stroke="#ffb020" strokeWidth="4" strokeLinecap="round" />
        <path d="M60 16 Q90 18 91 47 Q91 63 77 73 V78 H43 V73 Q29 63 29 47 Q30 18 60 16 Z" fill="#ffe066" {...line} />
        <path d="M43 78 H77 V88 Q77 94 70 94 H50 Q43 94 43 88 Z" fill="#c9bdff" {...line} />
        <path d="M43 86 H77" fill="none" {...line} strokeWidth="2.6" />
      </>
    ),
  },
  chat: {
    eyes: [46, 74, 46], mouth: [60, 61],
    say: ['Say hi to your trainer!', 'No question is silly.', 'Blah blah, but useful.'],
    body: (
      <>
        <path d="M34 18 H86 Q104 18 104 36 V62 Q104 80 86 80 H58 L38 97 L41 80 H34 Q16 80 16 62 V36 Q16 18 34 18 Z" fill="#a78bfa" {...line} />
        <path d="M27 40 Q27 29 38 28" fill="none" stroke="#e9e1ff" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  rocket: {
    eyes: [51, 69, 47], mouth: [60, 60],
    say: ['3, 2, 1, learn!', 'Aim high, land softly.', 'Fuel: curiosity.'],
    body: (
      <>
        <path d="M50 84 Q46 100 60 112 Q74 100 70 84 Z" fill="#ff8a2a" {...line} />
        <path d="M40 58 L25 76 V88 L42 80 Z M80 58 L95 76 V88 L78 80 Z" fill="#e83e9c" {...line} />
        <path d="M60 5 Q84 26 80 66 L76 86 H44 L40 66 Q36 26 60 5 Z" fill="#f3efff" {...line} />
        <path d="M60 5 Q73 16 77 32 H43 Q47 16 60 5 Z" fill="#7c5cff" {...line} />
      </>
    ),
  },
  bag: {
    eyes: [46, 74, 54], mouth: [60, 68],
    say: ['Office mode: on.', 'Real work, real skills.', 'I carry your dreams and a lunch box.'],
    body: (
      <>
        <path d="M44 34 V25 Q44 18 51 18 H69 Q76 18 76 25 V34" fill="none" {...line} strokeWidth="5" />
        <rect x="18" y="33" width="84" height="55" rx="13" fill="#ff9d4d" {...line} />
        <path d="M18 44 Q60 34 102 44" fill="none" {...line} strokeWidth="2.6" />
        <rect x="53" y="35" width="14" height="10" rx="3" fill="#ffe066" {...line} strokeWidth="2.6" />
      </>
    ),
  },
  scroll: {
    eyes: [49, 71, 46], mouth: [60, 60],
    say: ['Officially awesome.', 'Scan me, I am real!', 'Your name looks good on me.'],
    body: (
      <>
        <path d="M70 72 L66 102 L76 95 L86 102 L82 72 Z" fill="#e83e9c" {...line} />
        <rect x="24" y="18" width="72" height="62" rx="9" fill="#fff6df" {...line} />
        <path d="M34 28 H86" fill="none" stroke="#ffb020" strokeWidth="4" strokeLinecap="round" />
        <circle cx="76" cy="75" r="11" fill="#ffc93c" {...line} />
      </>
    ),
  },
  coin: {
    eyes: [48, 72, 50], mouth: [60, 64],
    say: ['Cha-ching, receipt ready.', 'Count me twice.', 'I like clean balances.'],
    body: (
      <>
        <circle cx="60" cy="54" r="38" fill="#ffc93c" {...line} />
        <circle cx="60" cy="54" r="30" fill="#ffdf73" stroke="#e59a00" strokeWidth="2.6" strokeDasharray="5 5" />
      </>
    ),
  },
  cone: {
    eyes: [50, 70, 58], mouth: [60, 72],
    say: ['Wrong turn! Follow me.', 'This track is closed.', 'Even maps get lost.'],
    body: (
      <>
        <path d="M51 12 H69 L86 84 H34 Z" fill="#ff8a2a" {...line} />
        <path d="M46.500 32 H73.500 L77 46 H43 Z" fill="#fff" {...line} strokeWidth="2.8" />
        <rect x="22" y="83" width="76" height="11" rx="5" fill="#ff8a2a" {...line} />
      </>
    ),
  },
  shield: {
    eyes: [48, 72, 48], mouth: [60, 63],
    say: ['Halt! Friend or phishing?', 'Two steps are safer than one.', 'Backups are love.'],
    body: (
      <>
        <path d="M60 12 Q76 24 96 24 Q98 72 60 94 Q22 72 24 24 Q44 24 60 12 Z" fill="#3ddc84" {...line} />
        <path d="M60 22 Q46 32 34 33 Q35 62 60 82" fill="none" stroke="#c8ffe0" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  cloud: {
    eyes: [47, 73, 54], mouth: [60, 68],
    say: ['I am someone else’s computer.', 'Light and scalable.', 'No rain, only deployments.'],
    body: (
      <>
        <path d="M32 88 Q12 88 12 70 Q12 54 29 52 Q31 26 56 26 Q75 26 81 43 Q107 42 108 67 Q108 88 88 88 Z" fill="#8be4ff" {...line} />
        <path d="M38 50 Q41 36 54 35" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  chart: {
    eyes: [51, 69, 40], mouth: [60, 54],
    say: ['Numbers tell stories.', 'My trend is up!', 'Label your axes, please.'],
    body: (
      <>
        <rect x="18" y="56" width="22" height="36" rx="6" fill="#16bfe8" {...line} />
        <rect x="80" y="44" width="22" height="48" rx="6" fill="#ff7ac0" {...line} />
        <rect x="38" y="18" width="44" height="74" rx="9" fill="#7c9bff" {...line} />
      </>
    ),
  },
  robot: {
    eyes: [47, 73, 50], mouth: [60, 66],
    say: ['Beep. I read your lessons.', 'I learn, you learn.', 'My cousin is a calculator.'],
    body: (
      <>
        <path d="M60 24 V14" fill="none" {...line} />
        <circle cx="60" cy="10" r="5.500" fill="#ff8a2a" {...line} />
        <rect x="22" y="24" width="76" height="60" rx="18" fill="#c084fc" {...line} />
        <rect x="31" y="34" width="58" height="42" rx="13" fill="#f3e8ff" />
        <path d="M22 46 H15 V62 H22 M98 46 H105 V62 H98" fill="#ffc93c" {...line} />
      </>
    ),
  },
  paint: {
    eyes: [48, 72, 48], mouth: [60, 64],
    say: ['White space is not empty.', 'Contrast first, sparkle later.', 'Oops, happy little pixel.'],
    body: (
      <>
        <path d="M60 14 Q104 14 104 50 Q104 68 86 68 Q76 68 78 78 Q80 92 60 92 Q16 90 16 52 Q16 14 60 14 Z" fill="#ffd9ec" {...line} />
        <circle cx="38" cy="30" r="6" fill="#4f35e0" /><circle cx="60" cy="25" r="6" fill="#ff8a2a" /><circle cx="83" cy="31" r="6" fill="#16bfe8" /><circle cx="30" cy="64" r="6" fill="#12a150" />
      </>
    ),
  },
  horn: {
    eyes: [50, 72, 46], mouth: [62, 60],
    say: ['Attention please!', 'Hear ye, hear ye.', 'I was born loud.'],
    body: (
      <>
        <path d="M40 74 L44 94 H56 L54 74 Z" fill="#7c5cff" {...line} />
        <path d="M30 36 L88 14 Q100 48 88 82 L30 66 Q20 51 30 36 Z" fill="#ff8a2a" {...line} />
        <ellipse cx="89" cy="48" rx="9" ry="34" fill="#ffd3a8" {...line} />
        <path d="M106 34 l8 -5 M108 48 h9 M106 62 l8 5" fill="none" {...line} />
      </>
    ),
  },
};
export const DOODLE_NAMES = Object.keys(CHARACTERS);

const MOUTHS = {
  happy: 'M-8 0 Q0 9 8 0',
  wow: 'M-4 1 a4 5 0 1 0 8 0 a4 5 0 1 0 -8 0',
  sad: 'M-7 5 Q0 -3 7 5',
  smile: 'M-10 -1 Q0 13 10 -1 Z',
};

// One mouse listener for all characters on the page
const eyes = new Set();
let waiting = false;
if (typeof window !== 'undefined') {
  window.addEventListener('pointermove', (event) => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => {
      waiting = false;
      eyes.forEach((look) => look(event.clientX, event.clientY));
    });
  }, { passive: true });
}

export default function Doodle({ name = 'lappy', size = 110, mood = 'happy', running = false, hideEyes = false, quiet = false, className = '' }) {
  const character = CHARACTERS[name] || CHARACTERS.lappy;
  const svg = useRef(null);
  const pupils = useRef(null);
  const [jump, setJump] = useState(false);
  const [words, setWords] = useState('');
  const blink = useMemo(() => `${-Math.random() * 5}s`, []);
  const [left, right, eyeY] = character.eyes;
  const [mouthX, mouthY] = character.mouth;

  // Eyes follow the mouse
  useEffect(() => {
    const look = (x, y) => {
      const box = svg.current?.getBoundingClientRect();
      if (!box || !pupils.current) return;
      const angle = Math.atan2(y - (box.top + box.height * 0.42), x - (box.left + box.width / 2));
      pupils.current.setAttribute('transform', `translate(${(Math.cos(angle) * 2.8).toFixed(2)} ${(Math.sin(angle) * 3).toFixed(2)})`);
    };
    eyes.add(look);
    return () => eyes.delete(look);
  }, []);

  useEffect(() => {
    if (!words) return undefined;
    const timer = setTimeout(() => setWords(''), 2600);
    return () => clearTimeout(timer);
  }, [words]);

  const poke = () => {
    setJump(false);
    requestAnimationFrame(() => setJump(true));
    if (!quiet) setWords(character.say[Math.floor(Math.random() * character.say.length)]);
  };

  return (
    <span className={`relative inline-block shrink-0 ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {words && (
        <span className="pop glass glass-strong absolute bottom-[96%] left-1/2 z-30 w-max max-w-44 -translate-x-1/2 !rounded-2xl px-3 py-1.5 text-center text-sm font-semibold" style={{ translate: '-50% 0', transform: 'none' }}>
          {words}
        </span>
      )}
      <svg ref={svg} viewBox="0 0 120 120" width={size} height={size} onClick={poke} onAnimationEnd={(e) => e.animationName === 'hop' && setJump(false)} className={`doodle ${jump ? 'jump' : ''} ${running ? 'run' : ''}`} style={{ '--blink': blink }}>
        <ellipse cx="60" cy="115" rx="30" ry="4" fill={INK} opacity="0.13" />
        <g className="body">
          <g fill="none" {...line} strokeWidth="4">
            <path className="leg-l" d="M48 90 V110 H40" />
            <path className="leg-r" d="M72 90 V110 H80" />
            {hideEyes ? null : <path className="arm-l" d="M28 66 Q16 72 13 82" />}
            {hideEyes ? null : <path className="arm-r" d="M92 66 Q104 72 107 82" />}
          </g>
          <path d="M50 110 H37 M70 110 H83" stroke="#ff8a2a" strokeWidth="7" strokeLinecap="round" />
          {character.body}
          <g className="lids">
            <circle cx={left} cy={eyeY} r="7.200" fill="#fff" stroke={INK} strokeWidth="2.200" />
            <circle cx={right} cy={eyeY} r="7.200" fill="#fff" stroke={INK} strokeWidth="2.200" />
            <g ref={pupils}>
              <circle cx={left} cy={eyeY} r="3.600" fill={INK} />
              <circle cx={right} cy={eyeY} r="3.600" fill={INK} />
              <circle cx={left + 1.3} cy={eyeY - 1.4} r="1.200" fill="#fff" />
              <circle cx={right + 1.3} cy={eyeY - 1.4} r="1.200" fill="#fff" />
            </g>
          </g>
          <circle cx={left - 7} cy={eyeY + 11} r="3.600" fill="#ff5d8f" opacity="0.45" />
          <circle cx={right + 7} cy={eyeY + 11} r="3.600" fill="#ff5d8f" opacity="0.45" />
          <path d={MOUTHS[mood] || MOUTHS.happy} transform={`translate(${mouthX} ${mouthY})`} fill={mood === 'smile' || mood === 'wow' ? '#d1277f' : 'none'} stroke={INK} strokeWidth="2.800" strokeLinecap="round" strokeLinejoin="round" />
          {/* Hands in front of the eyes while a password is typed */}
          {hideEyes && (
            <g>
              <path d={`M26 74 Q22 ${eyeY + 8} ${left - 4} ${eyeY + 2} M94 74 Q98 ${eyeY + 8} ${right + 4} ${eyeY + 2}`} fill="none" {...line} strokeWidth="4" />
              <circle cx={left} cy={eyeY} r="10" fill="#ffb877" {...line} strokeWidth="2.600" />
              <circle cx={right} cy={eyeY} r="10" fill="#ffb877" {...line} strokeWidth="2.600" />
            </g>
          )}
        </g>
      </svg>
    </span>
  );
}
