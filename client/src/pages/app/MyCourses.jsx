import { Play, Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CourseCard } from '../../components/CourseCard.jsx';
import { FormModal } from '../../components/Form.jsx';
import TrackBar from '../../components/TrackBar.jsx';
import { Alert, Button, Card, Empty, Load, PageHead, Pagination, SearchBox, Select, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { courseFields } from './courseForm.js';

function StudentCourses() {
  const toast = useToast();
  const state = useFetch('/courses');
  const cancel = async (id) => {
    try {
      await api.delete(`/enrollments/${id}`);
      toast.success('Request cancelled.');
    } catch (error) {
      toast.error(error.message);
    }
    state.reload();
  };
  return (
    <>
      <PageHead title="My courses" text="All your tracks in one place." doodle="book"><Button kind="soft" to="/courses">Find more courses</Button></PageHead>
      <Load state={state}>
        {({ items }) =>
          items.length ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => {
                const open = Boolean(item.progress);
                const next = item.progress?.nextLesson;
                return (
                  <CourseCard key={item._id} course={item.course} to={open ? `/app/courses/${item.course._id}` : `/courses/${item.course._id}`}>
                    {open ? (
                      <div className="mt-2 grid gap-3">
                        <TrackBar compact percent={item.progress.percent} label={`Lap ${item.progress.lapsDone} of ${item.progress.lapsTotal} completed`} />
                        {next ? <Button size="sm" icon={Play} to={`/app/courses/${item.course._id}/lessons/${next._id}`}>Continue learning</Button> : <Button size="sm" kind="soft" to={`/app/courses/${item.course._id}/finish`}>Finish line</Button>}
                      </div>
                    ) : (
                      <div className="mt-2 grid gap-2">
                        <span><Status value={item.status} /></span>
                        {item.reason && <Alert>{item.reason}</Alert>}
                        {item.status === 'pending' && <Button size="sm" kind="soft" onClick={() => cancel(item._id)}>Cancel request</Button>}
                      </div>
                    )}
                  </CourseCard>
                );
              })}
            </div>
          ) : <Card><Empty doodle="rocket" title="No course yet" text="Pick a course and send your first request."><Button to="/courses">See courses</Button></Empty></Card>
        }
      </Load>
    </>
  );
}

function StaffCourses({ isAdmin }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ search: '', status: '', page: 1 });
  const [creating, setCreating] = useState(false);
  const search = useDebounce(filters.search);
  const state = useFetch('/courses', { ...filters, search });
  const { data: trainers } = useFetch(isAdmin ? '/admin/trainer-options' : null);
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));

  const create = async (values) => {
    const { data } = await api.post('/courses', values);
    toast.success('Course created as a draft. Now add laps and lessons.');
    navigate(`/app/courses/${data._id}`);
  };
  return (
    <>
      <PageHead title={isAdmin ? 'Courses' : 'My courses'} text="Create a course, add laps and lessons, then publish it." doodle="book"><Button icon={Plus} disabled={isAdmin && !trainers} onClick={() => setCreating(true)}>New course</Button></PageHead>
      <Card className="mb-5 flex flex-wrap gap-2.5 !p-3">
        <SearchBox value={filters.search} onChange={set('search')} placeholder="Search courses" />
        <Select label="Status" value={filters.status} onChange={set('status')} options={[['', 'All'], ['draft', 'Draft'], ['published', 'Published'], ['archived', 'Archived']]} />
      </Card>
      <Load state={state}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{data.items.map((course) => <CourseCard key={course._id} course={course} to={`/app/courses/${course._id}`}><div className="mt-1"><Status value={course.status} /></div></CourseCard>)}</div>
            ) : <Card><Empty doodle="book" title="No course found" text="Create a new course or change the filter." /></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
          </>
        )}
      </Load>
      {creating && <FormModal wide title="New course" submitText="Create course" fields={courseFields(isAdmin ? trainers : null)} onSubmit={create} onClose={() => setCreating(false)} />}
    </>
  );
}

export default function MyCourses() {
  const { user } = useAuth();
  return user.role === 'student' ? <StudentCourses /> : <StaffCourses isAdmin={user.role === 'admin'} />;
}
