import { useState } from 'react';
import { Chips, PageHead } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import AssignmentList from '../course/AssignmentList.jsx';

export default function Assignments() {
  const { user } = useAuth();
  const isStudent = user.role === 'student';
  const [view, setView] = useState('todo');
  return (
    <>
      <PageHead title="Assignments" text={isStudent ? 'Submit before the deadline. You can send a new version until then.' : 'All assignments with work that waits for your review.'} doodle="pencil" />
      <div className="mb-4"><Chips label="Show" value={view} onChange={setView} options={isStudent ? [['todo', 'To do'], ['done', 'Submitted'], ['all', 'All']] : [['todo', 'To review'], ['all', 'All']]} /></div>
      <AssignmentList view={view} showCourse />
    </>
  );
}
