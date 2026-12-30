import { Award } from 'lucide-react';
import { useState } from 'react';
import TrackBar from '../../components/TrackBar.jsx';
import { Badge, Button, Card, Confirm, Empty, Load, Person, SearchBox, Status, Table } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';

export default function StudentsTab({ course }) {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [issue, setIssue] = useState(null);
  const state = useFetch(`/courses/${course._id}/students`);
  const columns = [
    ['Student', (row) => <Person user={row.student} text={row.student.email} />],
    ['Batch', (row) => row.batch?.name],
    ['Progress', (row) => <div className="w-44"><TrackBar compact percent={row.progress.percent} /><span className="text-sm text-soft">Lap {row.progress.lapsDone} of {row.progress.lapsTotal}, {row.progress.percent}%</span></div>],
    ['Attendance', (row) => (row.attendance.percent === null ? '-' : <Badge tone={row.attendance.percent >= course.minAttendance ? 'good' : 'bad'}>{row.attendance.percent}%</Badge>)],
    ['Status', (row) => (row.status === 'completed' ? <Status value="completed" /> : <Button size="sm" kind="soft" icon={Award} onClick={() => setIssue(row)}>Issue certificate</Button>)],
  ];
  return (
    <Card>
      <div className="mb-3 flex"><SearchBox value={search} onChange={setSearch} placeholder="Search students" /></div>
      <Load state={state}>{(rows) => <Table columns={columns} rows={rows.filter((row) => row.student.name.toLowerCase().includes(search.toLowerCase()))} empty={<Empty doodle="lappy" title="No students found" text="Approved students appear here." />} />}</Load>
      {issue && <Confirm title={`Issue a certificate to ${issue.student.name}?`} text="This works only when the student meets all certificate rules of this course." action="Issue certificate" kind="main" onClose={() => setIssue(null)} onConfirm={async () => { await api.post(`/certificates/course/${course._id}/issue`, { student: issue.student._id }); toast.success('Certificate issued.'); state.reload(); }} />}
    </Card>
  );
}
