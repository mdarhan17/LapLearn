// Extra feature: Lappy, the helper in the corner. Click for a tip about the page you are on.
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext.jsx';
import Doodle from './Doodle.jsx';

const TIPS = [
  [/lessons/, ['Write a note in your own words. It stays private.', 'Mark the lesson as done to move me forward!']],
  [/quizzes|quiz\//, ['Read all options before you choose.', 'The timer runs on the server, so do not rush the refresh button.']],
  [/assignments/, ['You can send a new version until the deadline.', 'A README makes trainers smile.']],
  [/courses/, ['Open a lap and finish one small lesson.', 'Stuck? Ask in the Doubts tab.']],
  [/chat/, ['Tell your trainer what you already tried.', 'You can send files here too.']],
  [/applications|internships/, ['Short notes about real projects work best.', 'Add a work log on the same day. Memory is slippery.']],
  [/focus/, ['25 minutes on, 5 minutes off. Go!']],
  [/calendar/, ['Click a day to see everything on it.']],
  [/reports/, ['The CSV file opens in Excel.']],
  [/./, ['Press Ctrl and K to search anything.', 'Click me, I like to jump.', 'Move your mouse. I am watching. Kindly.', 'One small lap today is enough.']],
];

// Any page can make Lappy talk: buddySay('Great job!')
export const buddySay = (text) => window.dispatchEvent(new CustomEvent('laplearn:say', { detail: text }));

export default function Buddy() {
  const { pathname } = useLocation();
  const { buddy, setBuddy } = useTheme();
  const [words, setWords] = useState('');
  const [mood, setMood] = useState('happy');

  useEffect(() => {
    const say = (event) => {
      setMood('smile');
      setWords(event.detail);
    };
    window.addEventListener('laplearn:say', say);
    return () => window.removeEventListener('laplearn:say', say);
  }, []);
  useEffect(() => {
    if (!words) return undefined;
    const timer = setTimeout(() => { setWords(''); setMood('happy'); }, 5000);
    return () => clearTimeout(timer);
  }, [words]);

  if (!buddy || /\/(chat|quiz)(\/|$)/.test(pathname)) return null; // never covers the message box
  const tip = () => {
    const [, list] = TIPS.find(([pattern]) => pattern.test(pathname));
    setWords(list[Math.floor(Math.random() * list.length)]);
  };
  return (
    <div className="group fixed bottom-2 right-3 z-40 hidden sm:block" onClick={tip}>
      {words && <p className="pop glass glass-strong absolute bottom-24 right-2 w-52 !rounded-2xl !rounded-br-md px-3.5 py-2.5 text-sm font-semibold" aria-live="polite">{words}</p>}
      <button type="button" aria-label="Hide Lappy" title="Hide Lappy (switch on again in Settings)" onClick={(e) => { e.stopPropagation(); setBuddy(false); }} className="absolute -left-1 top-0 z-10 grid h-6 w-6 place-items-center rounded-full bg-[var(--panel-strong)] opacity-0 transition-opacity focus:opacity-100 group-hover:opacity-100">
        <X size={14} />
      </button>
      <Doodle name="lappy" size={88} mood={mood} quiet />
    </div>
  );
}
