import { Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Field } from '../../components/Form.jsx';
import { Alert, Button, Modal } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import api from '../../services/api.js';

const EMPTY = () => ({ text: '', options: ['', '', '', ''], correct: 0, explanation: '' });
const SETTINGS = [
  { name: 'title', label: 'Title', required: true },
  { name: 'timeLimitMin', label: 'Time in minutes', type: 'number', min: 1, max: 180, required: true },
  { name: 'attemptLimit', label: 'Attempts allowed', type: 'number', min: 1, max: 20, required: true },
  { name: 'passPercent', label: 'Pass percentage', type: 'number', min: 0, max: 100, required: true },
];

export default function QuizEditor({ course, quiz, onClose, onSaved }) {
  const toast = useToast();
  const [settings, setSettings] = useState({ title: quiz?.title || '', timeLimitMin: quiz?.timeLimitMin || 10, attemptLimit: quiz?.attemptLimit || 2, passPercent: quiz?.passPercent ?? 50 });
  const [questions, setQuestions] = useState(() => quiz?.questions.map(({ text, options, correct, explanation }) => ({ text, options: [...options], correct, explanation: explanation || '' })) || [EMPTY()]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = quiz?.attemptCount > 0;

  const change = (index, values) => setQuestions((old) => old.map((q, i) => (i === index ? { ...q, ...values } : q)));
  const removeOption = (index, optionIndex) => {
    const q = questions[index];
    const options = q.options.filter((_, i) => i !== optionIndex);
    change(index, { options, correct: q.correct === optionIndex ? 0 : q.correct > optionIndex ? q.correct - 1 : q.correct });
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = { course: course._id, ...settings, questions };
      if (quiz) await api.put(`/quizzes/${quiz._id}`, data);
      else await api.post('/quizzes', data);
      toast.success(quiz ? 'Quiz saved.' : 'Quiz saved as a draft. Publish it when it is ready.');
      onSaved();
      onClose();
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <Modal wide title={quiz ? 'Edit quiz' : 'New quiz'} onClose={onClose}>
      <form onSubmit={save} className="grid gap-4">
        <div className="grid gap-3 sm:grid-cols-3">{SETTINGS.map((field) => <div key={field.name} className={field.name === 'title' ? 'sm:col-span-3' : ''}><Field field={field} value={settings[field.name]} onChange={(value) => setSettings((old) => ({ ...old, [field.name]: value }))} /></div>)}</div>
        {locked && <Alert tone="warn">Students already tried this quiz, so the questions are locked.</Alert>}
        <fieldset disabled={locked} className="grid gap-4">
          {questions.map((question, i) => (
            <div key={i} className="grid gap-2.5 rounded-3xl bg-violet/10 p-4">
              <div className="flex items-center justify-between"><strong className="font-display text-lg">Question {i + 1}</strong>{questions.length > 1 && <Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete question ${i + 1}`} onClick={() => setQuestions((old) => old.filter((_, n) => n !== i))} />}</div>
              <input className="input" required minLength={3} value={question.text} onChange={(e) => change(i, { text: e.target.value })} aria-label={`Question ${i + 1}`} placeholder="Write the question" />
              <p className="text-sm text-soft">Select the circle of the correct option.</p>
              {question.options.map((option, j) => (
                <div key={j} className="flex items-center gap-2">
                  <input type="radio" name={`correct-${i}`} checked={question.correct === j} onChange={() => change(i, { correct: j })} aria-label={`Option ${j + 1} is correct`} className="h-5 w-5 accent-[#12a150]" />
                  <input className="input" required value={option} onChange={(e) => change(i, { options: question.options.map((o, n) => (n === j ? e.target.value : o)) })} aria-label={`Question ${i + 1}, option ${j + 1}`} placeholder={`Option ${j + 1}`} />
                  {question.options.length > 2 && <Button size="sm" kind="ghost" icon={X} aria-label={`Remove option ${j + 1}`} onClick={() => removeOption(i, j)} />}
                </div>
              ))}
              {question.options.length < 6 && <div><Button size="sm" kind="ghost" icon={Plus} onClick={() => change(i, { options: [...question.options, ''] })}>Add option</Button></div>}
              <input className="input" value={question.explanation} onChange={(e) => change(i, { explanation: e.target.value })} aria-label={`Explanation for question ${i + 1}`} placeholder="Explanation, shown after the quiz (optional)" />
            </div>
          ))}
          {!locked && <div><Button kind="soft" icon={Plus} onClick={() => setQuestions((old) => [...old, EMPTY()])}>Add question</Button></div>}
        </fieldset>
        <Alert>{error}</Alert>
        <div className="flex justify-end gap-2"><Button kind="soft" onClick={onClose}>Cancel</Button><button type="submit" className="btn btn-main" disabled={busy}>Save quiz</button></div>
      </form>
    </Modal>
  );
}
