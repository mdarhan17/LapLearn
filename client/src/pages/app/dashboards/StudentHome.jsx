import { Flame, Play, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import Doodle from '../../../components/Doodle.jsx';
import TrackBar from '../../../components/TrackBar.jsx';
import { Alert, Button, Card, Empty, Status } from '../../../components/ui.jsx';
import { styleOf } from '../../../utils/categories.js';
import { niceDateTime, plural, timeLeft } from '../../../utils/format.js';

export default function StudentHome({ data }) {
  // The course to continue: the first one that is not finished
  const current = data.courses.find((item) => item.progress.percent < 100 && item.progress.lessonsTotal) || data.courses[0];
  const next = current?.progress.nextLesson;
  const lapNumber = current && Math.min(current.progress.lapsDone + 1, current.progress.lapsTotal);

  return (
    <div className="grid gap-5">
      {data.waiting > 0 && <Alert tone="warn">{plural(data.waiting, 'enrollment request')} waiting for the admin.</Alert>}

      {current ? (
        <section className="relative overflow-hidden rounded-[28px] p-6 text-white shadow-[0_24px_60px_-22px_#8a2be2] sm:p-8" style={{ background: `linear-gradient(115deg,#2f1bb0,${styleOf(current.course.category).from} 45%,${styleOf(current.course.category).to})`, '--soft': '#e9e2ff', '--line': '#1b1147' }}>
          <div className="flex items-start gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold text-white/90">{current.progress.percent === 100 ? 'All laps completed' : `You are on lap ${lapNumber} of ${current.progress.lapsTotal}`}</p>
              <h2 className="mt-1 text-3xl font-extrabold sm:text-4xl">{current.course.title}</h2>
              {next && <p className="mt-2 text-white/90">Next lesson: <strong>{next.title}</strong>, {next.minutes} min</p>}
            </div>
            <Doodle name={styleOf(current.course.category).doodle} size={130} className="max-sm:hidden" />
          </div>
          <div className="mt-4"><TrackBar percent={current.progress.percent} label={`Lap ${current.progress.lapsDone} of ${current.progress.lapsTotal} completed`} /></div>
          <Button kind="sun" icon={Play} className="mt-5 !text-lg" to={next ? `/app/courses/${current.course._id}/lessons/${next._id}` : `/app/courses/${current.course._id}/finish`}>{next ? 'Continue learning' : 'See my finish line'}</Button>
        </section>
      ) : (
        <Card><Empty doodle="rocket" title="Your track is empty" text="Choose a course and send a request. The admin approves it, and your first lap begins."><Button to="/courses">Find a course</Button></Empty></Card>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/app/league" className="glass glow flex items-center gap-3 p-4" style={{ '--glow': '#ffc93c' }}><Zap size={34} className="fill-orange/40 text-orange" aria-hidden="true" /><span><strong className="block font-display text-3xl leading-none">{data.xp}</strong><span className="text-soft">XP points</span></span></Link>
        <Link to="/app/league" className="glass glow flex items-center gap-3 p-4" style={{ '--glow': '#ff5d3b' }}><Flame size={34} className="fill-[#ff5d3b]/40 text-[#ff5d3b]" aria-hidden="true" /><span><strong className="block font-display text-3xl leading-none">{plural(data.streak, 'day')}</strong><span className="text-soft">learning streak</span></span></Link>
        <Link to="/app/focus" className="glass glow flex items-center gap-3 p-4 !py-2" style={{ '--glow': '#16bfe8' }}><Doodle name="clock" size={68} quiet /><span><strong className="block font-display text-xl leading-tight">Focus timer</strong><span className="text-soft">Start 25 minutes</span></span></Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-1 flex items-center justify-between"><h2 className="text-xl">Next live classes</h2><Link className="link" to="/app/sessions">All classes</Link></div>
          <ul className="row-line">{data.sessions.map((item) => <li key={item._id} className="py-3"><strong className="block">{item.title}</strong><span className="text-sm text-soft">{niceDateTime(item.startAt)}, {item.course.title}</span></li>)}</ul>
          {!data.sessions.length && <p className="py-6 text-soft">No class is planned right now.</p>}
        </Card>
        <Card>
          <div className="mb-1 flex items-center justify-between"><h2 className="text-xl">Deadlines</h2><Link className="link" to="/app/calendar">Calendar</Link></div>
          <ul className="row-line">
            {data.deadlines.map((item) => {
              const left = timeLeft(item.dueAt);
              return (
                <li key={item._id}><Link to={item.link} className="flex items-center justify-between gap-3 rounded-2xl px-1 py-3 transition-all hover:translate-x-1"><span className="min-w-0"><strong className="block truncate">{item.title}</strong><span className="block truncate text-sm text-soft">{item.place}</span></span><Status value={left === 'overdue' ? 'overdue' : 'pending'}>{left}</Status></Link></li>
              );
            })}
          </ul>
          {!data.deadlines.length && <p className="py-6 text-soft">Nothing is due. Enjoy the breeze.</p>}
        </Card>
      </div>

      {data.courses.length > 0 && (
        <Card>
          <h2 className="mb-3 text-xl">All my laps</h2>
          <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
            {data.courses.map(({ course, progress, attendance }) => (
              <Link key={course._id} to={`/app/courses/${course._id}`} className="rounded-2xl p-2 transition-colors hover:bg-violet/10">
                <strong className="block">{course.title}</strong>
                <TrackBar compact percent={progress.percent} label={`Lap ${progress.lapsDone} of ${progress.lapsTotal} completed`} />
                <span className="mt-1 block text-sm text-soft">{attendance.percent === null ? 'No attendance yet' : `${attendance.percent}% attendance`}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {data.results.length > 0 && (
        <Card>
          <div className="mb-1 flex items-center justify-between"><h2 className="text-xl">Latest quiz results</h2><Link className="link" to="/app/results">All results</Link></div>
          <ul className="row-line">{data.results.map((item) => <li key={item._id}><Link to={`/app/attempts/${item._id}`} className="flex items-center justify-between py-3 transition-all hover:translate-x-1"><strong>{item.quiz?.title}</strong><span className="flex items-center gap-3"><strong>{item.percent}%</strong><Status value={item.passed ? 'passed' : 'failed'} /></span></Link></li>)}</ul>
        </Card>
      )}
    </div>
  );
}
