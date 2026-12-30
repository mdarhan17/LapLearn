import { useRef, useState } from 'react';
import { CourseCover } from '../../components/CourseCard.jsx';
import Form from '../../components/Form.jsx';
import { Button, Card, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { courseFields } from '../app/courseForm.js';

const ACTIONS = { draft: [['published', 'Publish', 'main'], ['archived', 'Archive', 'soft']], published: [['draft', 'Back to draft', 'soft'], ['archived', 'Archive', 'soft']], archived: [['published', 'Publish again', 'main']] };

export default function CourseSettings({ course, reload }) {
  const { user } = useAuth();
  const toast = useToast();
  const input = useRef(null);
  const [busy, setBusy] = useState('');
  const isAdmin = user.role === 'admin';
  const { data: trainers } = useFetch(isAdmin ? '/admin/trainer-options' : null);

  const run = async (name, action, message) => {
    setBusy(name);
    try {
      await action();
      toast.success(message);
      await reload();
    } catch (error) {
      toast.error(error.message);
    }
    setBusy('');
  };
  const upload = (event) => {
    const form = new FormData();
    form.append('file', event.target.files[0]);
    event.target.value = '';
    run('photo', () => api.post(`/courses/${course._id}/thumbnail`, form), 'Thumbnail updated.');
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <h2 className="mb-4 text-xl">Course details</h2>
        {(!isAdmin || trainers) && <Form initial={{ ...course, trainer: course.trainer?._id }} fields={courseFields(isAdmin ? trainers : null)} submitText="Save changes" onSubmit={async (values) => { await api.put(`/courses/${course._id}`, values); toast.success('Course saved.'); await reload(); }} />}
      </Card>
      <div className="grid content-start gap-5">
        <Card className="grid gap-3"><h2 className="flex items-center gap-2 text-xl">Status <Status value={course.status} /></h2><p className="text-soft">Only published courses are on the website. Joined students keep their access to an archived course.</p><div className="flex flex-wrap gap-2">{ACTIONS[course.status].map(([status, text, kind]) => <Button key={status} size="sm" kind={kind} busy={busy === status} onClick={() => run(status, () => api.put(`/courses/${course._id}/status`, { status }), 'Status changed.')}>{text}</Button>)}</div><Button size="sm" kind="ghost" to={`/courses/${course._id}`}>See the public page</Button></Card>
        <Card className="grid gap-3"><h2 className="text-xl">Thumbnail</h2><CourseCover course={course} /><input ref={input} type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={upload} /><Button size="sm" kind="soft" busy={busy === 'photo'} onClick={() => input.current.click()}>Upload image</Button><p className="text-sm text-soft">PNG, JPG or WebP, up to 3 MB. Without an image, the doodle cover is shown.</p></Card>
      </div>
    </div>
  );
}
