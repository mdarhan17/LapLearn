import { lazy } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { Load, PageHead } from '../../components/ui.jsx';
import StudentHome from './dashboards/StudentHome.jsx';
import TrainerHome from './dashboards/TrainerHome.jsx';

// Loaded separately, because only the admin needs the chart library.
const AdminHome = lazy(() => import('./dashboards/AdminHome.jsx'));
const HOMES = { admin: AdminHome, trainer: TrainerHome, student: StudentHome };
const LINES = {
  admin: 'Here is what is happening on the track today.',
  trainer: 'Your students are warming up.',
  student: 'Pick up where you stopped.',
};

export default function Dashboard() {
  const { user } = useAuth();
  const state = useFetch('/dashboard');
  const Home = HOMES[user.role];
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <>
      <PageHead title={`${hello}, ${user.name.split(' ')[0]}`} text={LINES[user.role]} mood="smile" />
      <Load state={state}>{(data) => <Home data={data} reload={state.reload} />}</Load>
    </>
  );
}
