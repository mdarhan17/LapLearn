import { Link } from 'react-router-dom';
import { Avatar, Card, Empty, Load, PageHead, Stars } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';

export default function Trainers() {
  const state = useFetch('/public/trainers');
  return (
    <>
      <PageHead title="Trainers" text="The people who run next to you, one lap at a time." doodle="bulb" />
      <Load state={state}>
        {(trainers) => (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trainers.map((trainer) => (
              <Card key={trainer._id} glow="#8b5cf6" className="flex flex-col gap-3">
                <div className="flex items-center gap-4"><Avatar user={trainer} size={72} /><div><h2 className="text-2xl">{trainer.name}</h2><Stars value={trainer.rating} count={trainer.ratingCount} /></div></div>
                <p className="font-semibold text-brand">{trainer.expertise}</p>
                <p className="text-soft">{trainer.bio}</p>
                {trainer.courses.length > 0 && <ul className="mt-auto grid gap-1.5 border-t border-[var(--hair)] pt-3">{trainer.courses.map((course) => <li key={course._id}><Link className="link" to={`/courses/${course._id}`}>{course.title}</Link></li>)}</ul>}
              </Card>
            ))}
            {!trainers.length && <Card className="sm:col-span-2 lg:col-span-3"><Empty doodle="bulb" title="No trainers yet" text="Trainers appear here after the admin adds them." /></Card>}
          </div>
        )}
      </Load>
    </>
  );
}
