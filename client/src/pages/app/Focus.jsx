// Extra feature: focus timer (25 minutes of work, then a 5 minute break)
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buddySay } from '../../components/Buddy.jsx';
import { celebrate } from '../../components/Confetti.jsx';
import Doodle from '../../components/Doodle.jsx';
import { Button, Card, Chips, PageHead } from '../../components/ui.jsx';

const MODES = { focus: ['Focus', 25], short: ['Short break', 5], long: ['Long break', 15] };

export default function Focus() {
  const [mode, setMode] = useState('focus');
  const total = MODES[mode][1] * 60;
  const [left, setLeft] = useState(total);
  const [endAt, setEndAt] = useState(null); // clock time of the end, so a sleeping tab stays correct
  const [rounds, setRounds] = useState(0);
  const running = endAt !== null;

  useEffect(() => {
    if (!endAt) return undefined;
    const tick = () => {
      const seconds = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds > 0) return;
      setEndAt(null);
      celebrate();
      if (mode === 'focus') {
        setRounds((n) => n + 1);
        buddySay('Lap done! Drink some water.');
      } else buddySay('Break is over. Next lap?');
    };
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [endAt, mode]);

  const choose = (next) => {
    setMode(next);
    setEndAt(null);
    setLeft(MODES[next][1] * 60);
  };
  const clock = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
  useEffect(() => {
    document.title = running ? `${clock} ${MODES[mode][0]}` : 'Focus timer';
  }, [clock, running, mode]);

  const length = 2 * Math.PI * 120;
  return (
    <>
      <PageHead title="Focus timer" text="One quiet lap for one small task." doodle="clock" />
      <Card className="mx-auto grid max-w-xl justify-items-center gap-6 !py-8">
        <Chips label="Mode" value={mode} onChange={choose} options={Object.entries(MODES).map(([key, [name]]) => [key, name])} />
        <div className="relative grid h-72 w-72 place-items-center">
          <svg viewBox="0 0 280 280" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="140" cy="140" r="120" fill="none" stroke="var(--hair)" strokeWidth="18" />
            <circle cx="140" cy="140" r="120" fill="none" stroke="url(#focusGradient)" strokeWidth="18" strokeLinecap="round" strokeDasharray={length} strokeDashoffset={length * (1 - left / total)} style={{ transition: 'stroke-dashoffset 0.5s linear', filter: 'drop-shadow(0 0 12px #e83e9c)' }} />
            <defs><linearGradient id="focusGradient"><stop stopColor="#4f35e0" /><stop offset="0.5" stopColor="#e83e9c" /><stop offset="1" stopColor="#ff8a2a" /></linearGradient></defs>
          </svg>
          <div className="grid justify-items-center"><Doodle name={mode === 'focus' ? 'pencil' : 'cloud'} size={92} running={running && mode === 'focus'} /><strong className="font-display text-6xl font-extrabold tabular-nums" role="timer">{clock}</strong></div>
        </div>
        <div className="flex gap-3">
          <Button icon={running ? Pause : Play} className="!px-7 !text-lg" onClick={() => setEndAt(running ? null : Date.now() + (left || total) * 1000)}>{running ? 'Pause' : 'Start'}</Button>
          <Button kind="soft" icon={RotateCcw} onClick={() => choose(mode)}>Reset</Button>
        </div>
        <p className="text-soft">Focus laps in this visit: <strong className="text-ink">{rounds}</strong></p>
      </Card>
    </>
  );
}
