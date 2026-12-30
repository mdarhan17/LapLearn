import { Link } from 'react-router-dom';
import { Button, Card, Empty, Person, Stars, Status } from '../../../components/ui.jsx';
import Doodle from '../../../components/Doodle.jsx';
import { styleOf } from '../../../utils/categories.js';
import { niceDateTime, niceTime, timeAgo } from '../../../utils/format.js';
import Tile from './Tile.jsx';

export default function TrainerHome({ data }) {
  const { counts } = data;
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Tile value={counts.toReview} label="Work to review" to="/app/assignments" doodle="pencil" color="#ff8a2a" />
        <Tile value={counts.unread} label="Unread messages" to="/app/chat" doodle="chat" color="#8b5cf6" />
        <Tile value={counts.students} label="Students" to="/app/courses" doodle="lappy" color="#16bfe8" />
        <Tile value={counts.newApplications} label="New applications" note={`${counts.interns} interns now`} to="/app/applications" doodle="bag" color="#e83e9c" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-xl">Today’s live classes</h2>
          {data.sessions.length ? (
            <ul className="row-line">
              {data.sessions.map((item) => (
                <li key={item._id} className="flex items-center gap-4 py-3">
                  <strong className="font-display text-xl text-brand">{niceTime(item.startAt)}</strong>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{item.title}</span><span className="block truncate text-sm text-soft">{item.course.title}, {item.batch.name}</span></span>
                  <Button size="sm" kind="soft" to="/app/sessions">Open</Button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-4 py-3"><Doodle name="clock" size={84} /><p className="text-soft">{data.nextSession ? <>Nothing today. Next: <strong className="text-ink">{data.nextSession.title}</strong>, {niceDateTime(data.nextSession.startAt)}.</> : 'No live class is planned.'}</p></div>
          )}
        </Card>
        <Card>
          <h2 className="mb-2 text-xl">Work to review</h2>
          {data.submissions.length ? (
            <ul className="row-line">
              {data.submissions.map((item) => (
                <li key={item._id}>
                  <Link to={`/app/courses/${item.course._id}/assignments`} className="flex items-center gap-3 rounded-2xl p-2.5 transition-all hover:translate-x-1 hover:bg-violet/15">
                    <span className="min-w-0 flex-1"><Person user={item.student} text={item.assignment.title} /></span>
                    <span className="shrink-0 text-sm text-soft">{timeAgo(item.submittedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty doodle="trophy" title="Nothing to review" text="New submissions appear here." />}
        </Card>
      </div>
      <Card>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">My courses</h2><Link className="link" to="/app/courses">Manage courses</Link></div>
        <ul className="grid gap-3 sm:grid-cols-2">
          {data.courses.map((course) => (
            <li key={course._id}>
              <Link to={`/app/courses/${course._id}`} className="flex items-center gap-3 rounded-2xl p-2 transition-all hover:-translate-y-1 hover:bg-violet/15">
                <span className="rounded-2xl p-1 [--line:#1b1147]" style={{ background: `linear-gradient(135deg,${styleOf(course.category).from},${styleOf(course.category).to})` }}><Doodle name={styleOf(course.category).doodle} size={56} quiet /></span>
                <span className="min-w-0"><strong className="block truncate">{course.title}</strong><span className="flex gap-2"><Status value={course.status} />{course.ratingAverage > 0 && <Stars value={course.ratingAverage} />}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        {!data.courses.length && <Empty doodle="book" title="No course yet" text="Create your first course and add laps to it."><Button to="/app/courses">Create a course</Button></Empty>}
      </Card>
    </div>
  );
}
