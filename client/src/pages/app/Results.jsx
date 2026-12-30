import { Link } from 'react-router-dom';
import TrackBar from '../../components/TrackBar.jsx';
import { Button, Card, Empty, Load, PageHead, Status, Table } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { niceDate } from '../../utils/format.js';

export default function Results() {
  const quizzes = useFetch('/quizzes/results/mine');
  const attendance = useFetch('/attendance/mine');
  const assignments = useFetch('/assignments');
  return (
    <>
      <PageHead title="Results" text="Marks, quizzes and attendance." doodle="chart" />
      <div className="grid gap-5">
        <Card>
          <h2 className="mb-3 text-xl">Attendance</h2>
          <Load state={attendance}>
            {(rows) => rows.length ? (
              <div className="grid gap-x-8 gap-y-5 md:grid-cols-2">
                {rows.map((row) => <div key={row.course._id}><strong>{row.course.title}</strong>{row.percent === null ? <p className="text-soft">Not marked yet</p> : <><TrackBar compact percent={row.percent} label={`${row.present} present, ${row.late} late, ${row.absent} absent`} />{row.percent < row.course.minAttendance && <p className="mt-1 text-sm font-semibold text-[var(--bad)]">You need {row.course.minAttendance}% for the certificate.</p>}</>}</div>)}
              </div>
            ) : <Empty doodle="clock" title="No attendance yet" />}
          </Load>
        </Card>
        <Card>
          <h2 className="mb-1 text-xl">Assignments</h2>
          <Load state={assignments}>
            {(rows) => <Table rows={rows.filter((row) => row.mySubmission)} empty={<Empty doodle="pencil" title="No submissions yet" />} columns={[['Assignment', (r) => <Link className="link" to={`/app/courses/${r.course._id}/assignments`}>{r.title}</Link>], ['Course', (r) => r.course.title], ['Marks', (r) => (r.mySubmission.status === 'graded' ? <strong>{r.mySubmission.marks} / {r.maxMarks}</strong> : 'Not marked yet')], ['Status', (r) => <Status value={r.mySubmission.status === 'graded' ? (r.mySubmission.passed ? 'passed' : 'failed') : r.mySubmission.status} />]]} />}
          </Load>
        </Card>
        <Card>
          <h2 className="mb-1 text-xl">Quizzes</h2>
          <Load state={quizzes}>
            {(rows) => <Table rows={rows} empty={<Empty doodle="bulb" title="No quiz attempts yet" />} columns={[['Quiz', (r) => <strong>{r.quiz?.title}</strong>], ['Course', (r) => r.course?.title], ['Date', (r) => niceDate(r.startedAt)], ['Score', (r) => `${r.percent}%`], ['Result', (r) => <Status value={r.status === 'expired' ? 'expired' : r.passed ? 'passed' : 'failed'} />], ['Review', (r) => <Button size="sm" kind="soft" to={`/app/attempts/${r._id}`}>Review</Button>]]} />}
          </Load>
        </Card>
      </div>
    </>
  );
}
