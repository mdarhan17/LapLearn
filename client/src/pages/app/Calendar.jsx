// Extra feature: month calendar with classes, deadlines and internship tasks
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Button, Card, ErrorBox, PageHead } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { niceTime, toDateInput } from '../../utils/format.js';

const KINDS = { session: ['Live class', '#7352f7'], assignment: ['Assignment due', '#e0641a'], task: ['Internship task', '#d1277f'] };

export default function Calendar() {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [day, setDay] = useState(() => toDateInput(new Date()));
  const offset = (month.getDay() + 6) % 7; // the week starts on Monday
  const first = new Date(month.getFullYear(), month.getMonth(), 1 - offset);
  const last = new Date(first.getFullYear(), first.getMonth(), first.getDate() + 42);
  const { data, error, reload } = useFetch('/calendar', { from: first.toISOString(), to: last.toISOString() });

  const cells = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + i));
  const eventsOf = (key) => (data || []).filter((item) => toDateInput(item.at) === key);
  const move = (step) => setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
  const today = toDateInput(new Date());
  const chosen = eventsOf(day);

  return (
    <>
      <PageHead title="Calendar" text="Classes, deadlines and internship tasks together." doodle="clock" />
      {error && <ErrorBox message={error} onRetry={reload} />}
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <Card className="!p-3 sm:!p-5">
          <div className="mb-3 flex items-center justify-between">
            <Button kind="soft" size="sm" icon={ChevronLeft} aria-label="Previous month" onClick={() => move(-1)} />
            <h2 className="text-2xl">{month.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</h2>
            <Button kind="soft" size="sm" icon={ChevronRight} aria-label="Next month" onClick={() => move(1)} />
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm font-semibold text-soft">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((name) => <span key={name} className="py-1">{name}</span>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((date) => {
              const key = toDateInput(date);
              const events = eventsOf(key);
              const inMonth = date.getMonth() === month.getMonth();
              return (
                <button key={key} type="button" onClick={() => setDay(key)} aria-pressed={day === key} aria-label={`${date.toDateString()}, ${events.length} items`} className={`flex min-h-14 flex-col items-stretch gap-1 rounded-xl border p-1.5 text-left transition-all hover:-translate-y-0.5 hover:border-violet hover:shadow-[0_8px_20px_-10px_#8b5cf6] sm:min-h-24 ${day === key ? '!border-violet bg-violet/20' : 'border-transparent bg-[var(--panel)]'} ${inMonth ? '' : 'opacity-45'}`}>
                  <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold ${key === today ? 'bg-gradient-to-br from-[#4f35e0] to-[#c4267a] text-white' : ''}`}>{date.getDate()}</span>
                  <span className="flex flex-wrap gap-1 sm:hidden">{events.map((e) => <span key={e._id} className="h-2 w-2 rounded-full" style={{ background: KINDS[e.kind][1] }} />)}</span>
                  <span className="hidden gap-0.5 sm:grid">{events.slice(0, 2).map((e) => <span key={e._id} className="truncate rounded-md border-l-4 bg-[var(--panel-strong)] px-1.5 text-xs font-semibold" style={{ borderColor: KINDS[e.kind][1] }}>{e.title}</span>)}{events.length > 2 && <span className="px-1 text-xs text-soft">+{events.length - 2} more</span>}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-4 flex flex-wrap gap-4 text-sm">{Object.values(KINDS).map(([name, color]) => <span key={name} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-full" style={{ background: color }} />{name}</span>)}</p>
        </Card>
        <Card className="self-start">
          <h2 className="mb-2 text-xl">{new Date(`${day}T00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
          <ul className="row-line">{chosen.map((item) => <li key={item._id}><Link to={item.link} className="block py-3 transition-all hover:translate-x-1"><span className="text-sm font-semibold text-soft">{niceTime(item.at)}, {KINDS[item.kind][0].toLowerCase()}</span><strong className="block">{item.title}</strong><span className="text-sm text-soft">{item.place}</span></Link></li>)}</ul>
          {!chosen.length && <div className="grid justify-items-center py-6 text-center text-soft"><Doodle name="cloud" size={96} /><p className="mt-2">A free day.</p></div>}
        </Card>
      </div>
    </>
  );
}
