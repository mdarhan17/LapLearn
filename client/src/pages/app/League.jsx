// Extra feature: XP points, badges and the league table
import { Flame } from 'lucide-react';
import Doodle from '../../components/Doodle.jsx';
import { Avatar, Card, Empty, Load, PageHead } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { plural } from '../../utils/format.js';

function MyBadges() {
  const state = useFetch('/achievements');
  return (
    <Load state={state}>
      {({ xp, streak, rank, badges }) => (
        <>
          <Card className="mb-5 flex flex-wrap justify-around gap-6 text-center">
            {[[xp, 'XP points'], [plural(streak, 'day'), 'streak'], [`#${rank}`, 'your place']].map(([value, label]) => <div key={label}><strong className="block font-display text-4xl font-extrabold text-brand">{value}</strong><span className="text-soft">{label}</span></div>)}
          </Card>
          <h2 className="mb-1 text-2xl">Badges</h2>
          <p className="mb-3 text-soft">Lessons give 10 XP, assignments 25, quizzes 30 and certificates 100.</p>
          <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {badges.map((badge) => <Card key={badge.id} glow={badge.earned ? '#ffc93c' : '#7a72a0'} className={`grid justify-items-center !p-4 text-center ${badge.earned ? '' : 'opacity-60'}`}><Doodle name={badge.doodle} size={84} className={badge.earned ? '' : 'grayscale'} /><strong className="mt-1 leading-tight">{badge.name}</strong><span className="text-sm text-soft">{badge.about}</span></Card>)}
          </div>
        </>
      )}
    </Load>
  );
}

export default function League() {
  const { user } = useAuth();
  const state = useFetch('/leaderboard');
  return (
    <>
      <PageHead title="League table" text="Points come from real work: lessons, assignments, quizzes and certificates." doodle="trophy" mood="smile" />
      {user.role === 'student' && <MyBadges />}
      <Load state={state}>
        {(list) => list.length ? (
          <Card>
            <ol className="row-line">
              {list.map((student, i) => (
                <li key={student._id} className={`flex items-center gap-3 rounded-2xl px-2 py-2.5 transition-all hover:translate-x-1 ${student._id === user._id ? 'bg-violet/20' : ''}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-lg font-bold ${i < 3 ? 'text-[#2b1200] shadow-[0_0_16px_-2px_#ffb347]' : 'text-soft'}`} style={i < 3 ? { background: ['linear-gradient(135deg,#ffe066,#ffb020)', 'linear-gradient(135deg,#f1f1fb,#b9b8d6)', 'linear-gradient(135deg,#ffc79a,#e08a4a)'][i] } : undefined}>{i + 1}</span>
                  <Avatar user={student} size={40} />
                  <strong className="min-w-0 flex-1 truncate">{student.name}{student._id === user._id && ' (you)'}</strong>
                  {student.streak > 0 && <span className="inline-flex items-center gap-1 text-sm" title="Days in a row"><Flame size={16} className="text-[#ff5d3b]" aria-hidden="true" />{student.streak}</span>}
                  <strong className="w-20 text-right font-display text-lg">{student.xp} XP</strong>
                </li>
              ))}
            </ol>
          </Card>
        ) : <Card><Empty doodle="trophy" title="The league starts soon" text="Complete a lesson to get the first points." /></Card>}
      </Load>
    </>
  );
}
