// The room of one course. Students, the trainer and the admin use the same page,
// but each role sees different tabs and buttons.
import { useNavigate, useParams } from 'react-router-dom';
import { Card, Load, Status } from '../../components/ui.jsx';
import Doodle from '../../components/Doodle.jsx';
import TrackBar from '../../components/TrackBar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import { styleOf } from '../../utils/categories.js';
import AiHelper from './AiHelper.jsx';
import AnnouncementList from './AnnouncementList.jsx';
import AssignmentList from './AssignmentList.jsx';
import BatchesTab from './BatchesTab.jsx';
import CourseSettings from './CourseSettings.jsx';
import DoubtsTab from './DoubtsTab.jsx';
import FinishTab from './FinishTab.jsx';
import LapsTab from './LapsTab.jsx';
import QuizzesTab from './QuizzesTab.jsx';
import SessionList from './SessionList.jsx';
import StudentsTab from './StudentsTab.jsx';

export default function CourseRoom() {
  const { id, tab = 'laps' } = useParams();
  const navigate = useNavigate();
  const { aiEnabled } = useAuth();
  const state = useFetch(`/courses/${id}`);
  useTitle(state.data?.course.title || 'Course');

  return (
    <Load state={state}>
      {(room) => {
        const { course, manager, progress, enrollment } = room;
        const { from, to, doodle } = styleOf(course.category);
        const shared = { room, course, manager, reload: state.reload };
        const tabs = [
          ['laps', 'Laps', <LapsTab key="1" {...shared} />],
          ['sessions', 'Live classes', <SessionList key="2" course={course} manager={manager} />],
          ['assignments', 'Assignments', <AssignmentList key="3" course={course} manager={manager} />],
          ['quizzes', 'Quizzes', <QuizzesTab key="4" {...shared} />],
          ['doubts', 'Doubts', <DoubtsTab key="5" {...shared} />],
          ['news', 'Announcements', <AnnouncementList key="6" course={course} manager={manager} />],
          ...(aiEnabled ? [['ai', 'AI helper', <AiHelper key="7" course={course} />]] : []),
          ...(manager
            ? [['students', 'Students', <StudentsTab key="8" {...shared} />], ['batches', 'Batches', <BatchesTab key="9" {...shared} />], ['settings', 'Settings', <CourseSettings key="10" {...shared} />]]
            : [['finish', 'Finish line', <FinishTab key="11" {...shared} />]]),
        ];
        const active = tabs.find(([key]) => key === tab) || tabs[0];
        return (
          <>
            <header className="mb-4 rounded-[28px] p-5 text-white shadow-[0_24px_60px_-24px_var(--to)] sm:p-7" style={{ '--to': to, '--soft': '#efeaff', '--line': '#1b1147', background: `linear-gradient(115deg,#2f1bb0,${from} 40%,${to})` }}>
              <div className="flex items-center gap-4">
                <Doodle name={doodle} size={96} className="max-sm:hidden" />
                <div className="min-w-0 flex-1">
                  <h1 className="text-3xl font-extrabold sm:text-4xl">{course.title}</h1>
                  <p className="mt-1 text-white/90">{course.trainer?.name}{enrollment?.batch && `, ${enrollment.batch.name}, ${enrollment.batch.timing}`}</p>
                </div>
                {manager && <span className="rounded-full bg-[var(--panel-strong)] p-0.5"><Status value={course.status} /></span>}
              </div>
              {progress && <div className="mt-4"><TrackBar percent={progress.percent} label={`Lap ${progress.lapsDone} of ${progress.lapsTotal} completed`} /></div>}
            </header>
            <nav className="glass sticky top-[86px] z-20 mb-5 flex gap-1 overflow-x-auto !rounded-[20px] p-1.5" aria-label="Course sections">
              {tabs.map(([key, text]) => <button key={key} type="button" aria-current={active[0] === key ? 'page' : undefined} onClick={() => navigate(`/app/courses/${id}/${key}`, { replace: true })} className={`btn btn-sm shrink-0 ${active[0] === key ? 'btn-main' : 'btn-ghost !text-ink'}`}>{text}</button>)}
            </nav>
            {course.status === 'archived' && !manager && <Card className="mb-4">This course is archived. You can still read everything.</Card>}
            {active[2]}
          </>
        );
      }}
    </Load>
  );
}
