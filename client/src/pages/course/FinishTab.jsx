// Certificate rules, claim button and course review
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { celebrate } from '../../components/Confetti.jsx';
import Doodle from '../../components/Doodle.jsx';
import { Alert, Button, Card, Load, StarInput } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';

function ReviewForm({ course, review, onSaved }) {
  const toast = useToast();
  const [courseRating, setCourseRating] = useState(review?.courseRating || 0);
  const [trainerRating, setTrainerRating] = useState(review?.trainerRating || 0);
  const [comment, setComment] = useState(review?.comment || '');
  const [error, setError] = useState('');
  const save = async (event) => {
    event.preventDefault();
    if (!courseRating || !trainerRating) return setError('Choose stars for the course and the trainer.');
    setError('');
    try {
      const { data } = await api.post(`/courses/${course._id}/review`, { courseRating, trainerRating, comment });
      toast.success(data.message);
      onSaved();
    } catch (problem) {
      setError(problem.message);
    }
  };
  return (
    <Card as="form" onSubmit={save} className="grid content-start gap-4">
      <h2 className="text-2xl">{review ? 'Your feedback' : 'How was the race?'}</h2>
      <div><p className="font-semibold">Course</p><StarInput label="Course rating" value={courseRating} onChange={setCourseRating} /></div>
      <div><p className="font-semibold">Trainer: {course.trainer?.name}</p><StarInput label="Trainer rating" value={trainerRating} onChange={setTrainerRating} /></div>
      <label><span className="mb-1 block text-sm font-semibold">Comment (shown on the course page)</span><textarea className="input" rows={3} maxLength={600} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
      <Alert>{error}</Alert>
      <button type="submit" className="btn btn-main justify-self-start">{review ? 'Update feedback' : 'Send feedback'}</button>
    </Card>
  );
}

export default function FinishTab({ course, reload }) {
  const toast = useToast();
  const navigate = useNavigate();
  const state = useFetch(`/courses/${course._id}/certificate-rules`);
  const [busy, setBusy] = useState(false);
  const claim = async () => {
    setBusy(true);
    try {
      await api.post(`/certificates/course/${course._id}/claim`);
      celebrate();
      toast.success('Congratulations! Your certificate is ready.');
      await Promise.all([state.reload(), reload()]);
    } catch (error) {
      toast.error(error.message);
    }
    setBusy(false);
  };
  return (
    <Load state={state}>
      {({ rules, eligible, enrollmentStatus, review }) => {
        const finished = enrollmentStatus === 'completed';
        return (
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="grid content-start gap-4">
              <div className="flex items-center gap-4"><Doodle name="trophy" size={110} mood={finished || eligible ? 'smile' : 'happy'} /><div><h2 className="text-2xl">{finished ? 'You finished the race' : eligible ? 'You did it. Claim your certificate' : 'Almost there'}</h2><p className="text-soft">{finished ? 'Your certificate is in your collection.' : 'These rules must be green.'}</p></div></div>
              <ul className="row-line">{rules.map((rule) => <li key={rule.label} className="flex items-center gap-3 py-3"><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-white ${rule.ok ? 'bg-[#0b7a3b] shadow-[0_0_16px_-2px_#12a150]' : 'bg-[#8a82ab]'}`}>{rule.ok ? <Check size={18} aria-label="Done" /> : <X size={18} aria-label="Not done" />}</span><span><strong className="block">{rule.label}</strong><span className="text-sm text-soft">{rule.detail}</span></span></li>)}</ul>
              {finished ? <Button onClick={() => navigate('/app/certificates')}>Open my certificates</Button> : <Button kind="sun" busy={busy} disabled={!eligible} onClick={claim}>Claim certificate</Button>}
            </Card>
            {finished ? <ReviewForm key={review?._id} course={course} review={review} onSaved={state.reload} /> : <Card className="grid place-items-center gap-2 py-10 text-center"><Doodle name="chat" size={110} /><p className="max-w-xs text-soft">After the finish line you can rate the course and the trainer.</p></Card>}
          </div>
        );
      }}
    </Load>
  );
}
