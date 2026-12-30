import { useState } from 'react';
import { Button, Chips, PageHead } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import SessionList from '../course/SessionList.jsx';

export default function Sessions() {
  const { user } = useAuth();
  const [view, setView] = useState('next');
  return (
    <>
      <PageHead title="Live classes" text={user.role === 'student' ? 'The Join button works from 10 minutes before the start.' : 'To plan a class, open the course and use the Live classes tab.'} doodle="clock">{user.role !== 'student' && <Button kind="soft" to="/app/courses">Open a course</Button>}</PageHead>
      <div className="mb-4"><Chips label="Show" value={view} onChange={setView} options={[['next', 'Upcoming and live'], ['past', 'Past and cancelled']]} /></div>
      <SessionList view={view} showCourse />
    </>
  );
}
