import { Quote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CourseCard, InternshipCard } from '../../components/CourseCard.jsx';
import Doodle from '../../components/Doodle.jsx';
import HeroTrack from '../../components/HeroTrack.jsx';
import { Avatar, Button, Card, Empty, Load, Person, Stars } from '../../components/ui.jsx';
import brand from '../../config/brand.js';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import { CATEGORIES } from '../../utils/categories.js';
import { plural } from '../../utils/format.js';

const LANES = ['Web Development', 'Data Science', 'AI and ML', 'Cloud', 'Cybersecurity', 'Design'];

export default function Home() {
  useTitle('');
  const { user } = useAuth();
  const state = useFetch('/public/home');

  return (
    <div className="grid gap-20">
      <section className="grid items-center gap-10 lg:grid-cols-[1fr_1.12fr]">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-6xl">{brand.tagline}</h1>
          <p className="mt-5 max-w-lg text-lg text-soft">{brand.caption}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button to={user ? '/app' : '/register'} className="!px-6 !text-lg">{user ? 'Open my dashboard' : 'Start your first lap'}</Button>
            <Button kind="soft" to="/courses" className="!px-6 !text-lg">See courses</Button>
          </div>
          {state.data && (
            <p className="mt-6 text-soft">
              {plural(state.data.counts.courses, 'course')}, {plural(state.data.counts.internships, 'open internship')} and {plural(state.data.counts.certificates, 'certificate')} earned so far.
            </p>
          )}
        </div>
        <HeroTrack />
      </section>

      <section>
        <h2 className="text-3xl font-extrabold sm:text-4xl">Choose your lane</h2>
        <p className="mb-5 mt-1 text-soft">Point at a lane and watch who runs for you.</p>
        <div className="glass grid gap-2 overflow-hidden p-2.5">
          {LANES.map((name, i) => {
            const { from, to, doodle } = CATEGORIES[name];
            return (
              <Link key={name} to={`/courses?category=${encodeURIComponent(name)}`} className="lane relative flex h-[76px] items-center overflow-hidden rounded-[18px] text-white transition-[box-shadow] hover:shadow-[0_0_30px_-4px_var(--to)]" style={{ background: `linear-gradient(90deg,${from},${to})`, '--to': to }}>
                <span className="absolute inset-x-0 bottom-2 border-b-2 border-dashed border-white/45" aria-hidden="true" />
                <span className="absolute inset-y-0 right-0 w-3 opacity-90" style={{ background: 'repeating-conic-gradient(#fff 0 25%, #1b1147 0 50%) 0 0 / 12px 12px' }} aria-hidden="true" />
                <span className="lane-runner absolute top-0.5 [--line:#1b1147]"><Doodle name={doodle} size={72} running quiet /></span>
                <span className="mx-auto font-display text-xl font-bold drop-shadow sm:text-2xl"><span className="mr-3 opacity-80">{i + 1}</span>{name}</span>
              </Link>
            );
          })}
        </div>
      </section>

      <Load state={state}>
        {({ courses, internships, trainers, reviews }) => (
          <>
            <section>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <h2 className="text-3xl font-extrabold sm:text-4xl">Courses students like</h2>
                <Button kind="soft" to="/courses">All courses</Button>
              </div>
              {courses.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{courses.map((course) => <CourseCard key={course._id} course={course} />)}</div> : <Card><Empty doodle="book" title="The first courses are coming" text="Published courses appear here." /></Card>}
            </section>

            {internships.length > 0 && (
              <section>
                <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                  <h2 className="text-3xl font-extrabold sm:text-4xl">Internships closing soon</h2>
                  <Button kind="soft" to="/internships">All internships</Button>
                </div>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{internships.map((item) => <InternshipCard key={item._id} item={item} />)}</div>
              </section>
            )}

            <section className="grid gap-8 lg:grid-cols-[1fr_1.3fr]">
              <div>
                <h2 className="text-3xl font-extrabold sm:text-4xl">Your coaches</h2>
                <Card className="mt-5 grid gap-1 !p-3">
                  {trainers.map((trainer) => (
                    <Link key={trainer._id} to="/trainers" className="flex items-center gap-3 rounded-2xl p-2.5 transition-all hover:translate-x-1.5 hover:bg-violet/15">
                      <Avatar user={trainer} size={52} />
                      <span><strong className="block">{trainer.name}</strong><span className="text-sm text-soft">{trainer.expertise}</span></span>
                    </Link>
                  ))}
                  {!trainers.length && <p className="p-4 text-soft">Trainers will be shown here soon.</p>}
                </Card>
              </div>
              {reviews.length > 0 && (
                <div>
                  <h2 className="text-3xl font-extrabold sm:text-4xl">From the finish line</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {reviews.slice(0, 4).map((review, i) => (
                      <Card key={review._id} glow="#e83e9c" as="figure" className={i === 0 ? 'sm:col-span-2' : ''}>
                        <Quote size={26} className="mb-1 text-orange" aria-hidden="true" />
                        <blockquote className={i === 0 ? 'font-display text-2xl leading-snug' : ''}>{review.comment}</blockquote>
                        <figcaption className="mt-4 flex items-center justify-between gap-3"><Person user={review.student} text={review.course?.title} size={36} /><Stars value={review.courseRating} /></figcaption>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </Load>

      {!user && (
        <section className="relative overflow-hidden rounded-[32px] p-7 text-white shadow-[0_24px_60px_-20px_#e83e9c] sm:p-12" style={{ background: 'linear-gradient(110deg,#3a22c4,#8a2be2 45%,#c4267a 80%,#d9480f)' }}>
          <div className="relative z-10 max-w-lg">
            <h2 className="text-4xl font-extrabold">On your marks</h2>
            <p className="mb-6 mt-2 text-lg text-white/90">Create a free account, join a course and finish your first lesson today.</p>
            <Button kind="sun" to="/register" className="!text-lg">Create my account</Button>
          </div>
          <div className="mt-6 flex [--line:#1b1147] lg:absolute lg:bottom-6 lg:right-8 lg:mt-0">
            {['lappy', 'rocket', 'robot', 'trophy'].map((name) => <Doodle key={name} name={name} size={104} className="max-sm:!w-[25%]" />)}
          </div>
        </section>
      )}
    </div>
  );
}
