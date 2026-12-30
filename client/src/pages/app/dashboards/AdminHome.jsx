import { Link } from 'react-router-dom';
import { Button, Card, Empty, Person } from '../../../components/ui.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import api from '../../../services/api.js';
import { money } from '../../../utils/format.js';
import BarBox from './BarBox.jsx';
import Tile from './Tile.jsx';

export default function AdminHome({ data, reload }) {
  const toast = useToast();
  const { counts } = data;
  const approve = async (item) => {
    try {
      await api.put(`/enrollments/${item._id}/approve`);
      toast.success(`${item.student.name} is approved.`);
    } catch (error) {
      toast.error(error.message);
    }
    reload();
  };
  return (
    <div className="grid gap-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Tile value={counts.pendingEnrollments} label="Enrollments to approve" to="/app/enrollments" doodle="clock" color="#16bfe8" />
        <Tile value={counts.pendingApplications} label="New applications" to="/app/applications" doodle="bag" color="#ff8a2a" />
        <Tile value={money(counts.revenue)} label="Revenue" note={`${money(counts.due)} still to collect`} to="/app/payments" doodle="coin" color="#ffc93c" />
        <Tile value={counts.students} label="Students" to="/app/users?role=student" doodle="lappy" color="#7c5cff" />
        <Tile value={counts.trainers} label="Trainers" to="/app/users?role=trainer" doodle="bulb" color="#e83e9c" />
        <Tile value={`${counts.courses} + ${counts.internships}`} label="Courses and internships open" to="/app/courses" doodle="book" color="#12a150" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <BarBox title="Enrollment requests" data={data.enrollmentChart} color="#7352f7" unit="Requests" />
        <BarBox title="Revenue received" data={data.revenueChart} color="#e0641a" unit="Revenue" format={money} />
      </div>
      <Card>
        <div className="mb-2 flex items-center justify-between"><h2 className="text-xl">Waiting for you</h2><Link className="link" to="/app/enrollments">All requests</Link></div>
        {data.pending.length ? (
          <ul className="row-line">
            {data.pending.map((item) => (
              <li key={item._id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-56"><Person user={item.student} text={`${item.course?.title}, ${item.batch?.name}`} /></div>
                <Button size="sm" onClick={() => approve(item)}>Approve</Button>
              </li>
            ))}
          </ul>
        ) : <Empty doodle="trophy" title="All done" text="No request is waiting." />}
      </Card>
    </div>
  );
}
