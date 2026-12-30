import { Bookmark, BookmarkCheck, CalendarDays, Check, ChevronDown, Clock, Layers, Users } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CourseCover } from '../../components/CourseCard.jsx';
import Doodle from '../../components/Doodle.jsx';
import { Alert, Button, Card, Load, Person, Stars, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { fee, niceDate, plural, timeAgo } from '../../utils/format.js';

function EnrollBox({ course, batches, enrollment, reload }) {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [batch, setBatch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saved = user?.savedCourses?.includes(course._id);

  const enroll = async () => {
    if (!user) return navigate('/login', { state: { from: `/courses/${course._id}` } });
    setBusy(true);
    setError('');
    try {
      await api.post('/enrollments', { batch });
      toast.success('Request sent. The admin will check it soon.');
      reload();
    } catch (problem) {
      setError(problem.message);
    }
    setBusy(false);
  };
  const save = async () => {
    try {
      await api.post(`/profile/saved-courses/${course._id}`);
      refresh();
    } catch (problem) {
      toast.error(problem.message);
    }
  };

  const joined = ['approved', 'completed'].includes(enrollment?.status);
  const canAsk = !enrollment || enrollment.status === 'rejected';
  return (
    <Card className="grid gap-4 self-start lg:sticky lg:top-24">
      <CourseCover course={course} height={180} doodleSize={150} />
      <div className="flex items-center justify-between">
        <strong className="font-display text-4xl">{fee(course.fee)}</strong>
        {user?.role === 'student' && <Button kind="soft" size="sm" icon={saved ? BookmarkCheck : Bookmark} aria-pressed={saved} onClick={save}>{saved ? 'Saved' : 'Save'}</Button>}
      </div>

      {user && user.role !== 'student' ? (
        <Button kind="soft" to="/app/courses">Manage in the app</Button>
      ) : joined ? (
        <Button to={`/app/courses/${course._id}`}>Open course</Button>
      ) : enrollment?.status === 'pending' ? (
        <Alert tone="warn">Your request is waiting for the admin.</Alert>
      ) : null}

      {(!user || user.role === 'student') && canAsk && (
        <>
          {enrollment?.status === 'rejected' && <Alert>Your last request was not approved. {enrollment.reason}</Alert>}
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 font-semibold">Choose a batch</legend>
            {batches.map((item) => {
              const left = Math.max(0, item.seatLimit - item.seatsTaken);
              return (
                <label key={item._id} className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-3 transition-all ${batch === item._id ? 'border-violet bg-violet/15 shadow-[0_0_20px_-6px_#8b5cf6]' : 'hover:border-violet/50'} ${left ? '' : 'cursor-not-allowed opacity-55'}`}>
                  <input type="radio" name="batch" disabled={!left} checked={batch === item._id} onChange={() => setBatch(item._id)} className="mt-1 h-4 w-4 accent-[#8a2be2]" />
                  <span className="text-sm">
                    <strong className="block text-base">{item.name}</strong>
                    {item.timing}<br />{niceDate(item.startDate)} to {niceDate(item.endDate)}<br />
                    <span className={left < 4 ? 'font-bold text-[var(--bad)]' : 'text-soft'}>{left ? `${plural(left, 'seat')} left` : 'Batch full'}</span>
                  </span>
                </label>
              );
            })}
            {!batches.length && <p className="text-soft">No open batches at the moment.</p>}
          </fieldset>
          <Alert>{error}</Alert>
          <Button busy={busy} disabled={Boolean(user) && !batch} onClick={enroll}>{user ? 'Request to enroll' : 'Log in to enroll'}</Button>
        </>
      )}
    </Card>
  );
}

export default function CourseDetails() {
  const { id } = useParams();
  const state = useFetch(`/public/courses/${id}`);
  useTitle(state.data?.course.title || 'Course');

  return (
    <Load state={state}>
      {({ course, laps, batches, reviews, enrollment }) => (
        <div className="grid gap-8 lg:grid-cols-[1fr_350px]">
          <div className="grid min-w-0 content-start gap-8">
            <header>
              <h1 className="text-4xl font-extrabold sm:text-5xl">{course.title}</h1>
              <p className="mt-4 max-w-2xl text-lg text-soft">{course.description}</p>
              <p className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold">
                <span className="inline-flex items-center gap-1.5"><Clock size={18} aria-hidden="true" />{course.duration}</span>
                <span className="inline-flex items-center gap-1.5"><Layers size={18} aria-hidden="true" />{course.level}</span>
                <Stars value={course.ratingAverage} count={course.ratingCount} size={18} />
                {course.status !== 'published' && <Status value={course.status} />}
              </p>
            </header>

            {course.syllabus.length > 0 && (
              <section>
                <h2 className="mb-3 text-2xl">What you will learn</h2>
                <Card><ul className="grid gap-2.5 sm:grid-cols-2">{course.syllabus.map((point) => <li key={point} className="flex gap-2"><Check size={20} className="mt-0.5 shrink-0 text-[var(--good)]" aria-hidden="true" />{point}</li>)}</ul></Card>
              </section>
            )}

            <section>
              <h2 className="mb-3 text-2xl">The {plural(laps.length, 'lap')}</h2>
              <div className="grid gap-2.5">
                {laps.map((lap, i) => (
                  <details key={lap._id} className="glass group overflow-hidden" open={i === 0}>
                    <summary className="flex cursor-pointer list-none items-center gap-3 p-4 font-semibold hover:bg-violet/10">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4f35e0] to-[#c4267a] font-display text-lg text-white">{i + 1}</span>
                      <span className="flex-1">{lap.title}</span>
                      <span className="text-sm text-soft">{plural(lap.lessons.length, 'lesson')}</span>
                      <ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />
                    </summary>
                    <ul className="row-line px-5 pb-3">
                      {lap.lessons.map((lesson) => <li key={lesson._id} className="flex justify-between gap-3 py-2.5"><span>{lesson.title}</span><span className="shrink-0 text-sm text-soft">{lesson.minutes} min</span></li>)}
                    </ul>
                  </details>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-2xl">Your trainer</h2>
              <Card glow className="flex flex-wrap items-center gap-4"><Person user={course.trainer} text={course.trainer.expertise} size={60} /><p className="basis-full text-soft">{course.trainer.bio}</p></Card>
            </section>

            <section>
              <h2 className="mb-3 text-2xl">Reviews</h2>
              <Card className="row-line">
                {reviews.map((review) => (
                  <div key={review._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-3"><Person user={review.student} text={timeAgo(review.createdAt)} size={36} /><Stars value={review.courseRating} /></div>
                    {review.comment && <p className="mt-2">{review.comment}</p>}
                  </div>
                ))}
                {!reviews.length && <div className="flex items-center gap-4"><Doodle name="chat" size={70} /><p className="text-soft">No reviews yet. Students can rate the course after they complete it.</p></div>}
              </Card>
            </section>
            <p className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-soft">
              <span className="inline-flex items-center gap-1.5"><Users size={16} aria-hidden="true" />The admin approves each request</span>
              <span className="inline-flex items-center gap-1.5"><CalendarDays size={16} aria-hidden="true" />Certificate needs {course.minAttendance}% attendance{course.requireAssignments && ' and all assignments passed'}</span>
            </p>
          </div>
          <EnrollBox course={course} batches={batches} enrollment={enrollment} reload={state.reload} />
        </div>
      )}
    </Load>
  );
}
