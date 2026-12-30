import { Timer } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { celebrate } from '../../components/Confetti.jsx';
import Doodle from '../../components/Doodle.jsx';
import { Button, Card, Confirm, ErrorBox, Loading } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { useTitle } from '../../hooks/useSmall.js';
import api from '../../services/api.js';

export default function QuizPage() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [left, setLeft] = useState(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  const started = useRef(false);
  const sending = useRef(false);
  const latest = useRef([]);
  latest.current = answers;
  useTitle(data?.quiz.title || 'Quiz');

  useEffect(() => {
    if (started.current) return;
    started.current = true; // start only once
    api.post(`/quizzes/${quizId}/start`)
      .then(({ data: quiz }) => {
        // After a page refresh the chosen answers come back from this browser.
        let saved = [];
        try {
          saved = JSON.parse(sessionStorage.getItem(`quiz-${quiz.attemptId}`)) || [];
        } catch { /* nothing saved */ }
        setAnswers(quiz.questions.map((_, i) => saved[i] ?? -1));
        setData({ ...quiz, endAt: Date.now() + quiz.secondsLeft * 1000 });
        setLeft(quiz.secondsLeft);
      })
      .catch((problem) => setError(problem.message));
  }, [quizId]);

  const submit = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    try {
      const { data: result } = await api.post(`/attempts/${data.attemptId}/submit`, { answers: latest.current });
      sessionStorage.removeItem(`quiz-${data.attemptId}`);
      if (result.passed) celebrate();
      if (result.xp) toast.success(`Quiz passed. +${result.xp} XP`);
      navigate(`/app/attempts/${data.attemptId}`, { replace: true });
    } catch (problem) {
      sending.current = false;
      if (problem.status === 400) navigate(`/app/attempts/${data.attemptId}`, { replace: true });
      throw problem;
    }
  }, [data, navigate, toast]);

  // Countdown. The quiz is sent automatically at zero.
  useEffect(() => {
    if (!data) return undefined;
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.round((data.endAt - Date.now()) / 1000));
      setLeft(seconds);
      if (seconds === 0) {
        clearInterval(timer);
        submit().catch((problem) => toast.error(problem.message));
      }
    }, 500);
    return () => clearInterval(timer);
  }, [data, submit, toast]);

  const choose = (index, option) =>
    setAnswers((old) => {
      const next = old.map((value, i) => (i === index ? option : value));
      sessionStorage.setItem(`quiz-${data.attemptId}`, JSON.stringify(next));
      return next;
    });

  if (error) return <div className="mx-auto max-w-lg"><ErrorBox message={error} /><div className="mt-4 text-center"><Button kind="soft" onClick={() => navigate(-1)}>Go back</Button></div></div>;
  if (!data) return <Loading text="Shuffling to the start line..." />;
  const done = answers.filter((a) => a >= 0).length;
  const hurry = left <= 60;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="glass glass-strong sticky top-[86px] z-20 mb-5 flex items-center gap-3 !rounded-[22px] p-3">
        <Doodle name="clock" size={56} running={hurry} mood={hurry ? 'wow' : 'happy'} quiet />
        <div className="min-w-0 flex-1"><h1 className="truncate text-xl">{data.quiz.title}</h1><p className="text-sm text-soft">{done} of {data.questions.length} answered, attempt {data.attemptNo} of {data.quiz.attemptLimit}</p></div>
        <strong role="timer" className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-2 font-display text-2xl tabular-nums ${hurry ? 'bg-[#c4124f] text-white shadow-[0_0_24px_#e11d48]' : 'bg-violet/15'}`}><Timer size={20} aria-hidden="true" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong>
      </div>
      <ol className="grid gap-5">
        {data.questions.map((question, i) => (
          <li key={question._id}>
            <Card as="fieldset">
              <legend className="sr-only">Question {i + 1}</legend>
              <h2 className="mb-4 text-xl">{i + 1}. {question.text}</h2>
              <div className="grid gap-2">
                {question.options.map((option, j) => (
                  <label key={j} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-all hover:translate-x-1 ${answers[i] === j ? 'border-violet bg-violet/20 shadow-[0_0_22px_-8px_#8b5cf6]' : 'hover:border-violet/60'}`}>
                    <input type="radio" name={question._id} checked={answers[i] === j} onChange={() => choose(i, j)} className="h-5 w-5 shrink-0 accent-[#8a2be2]" />{option}
                  </label>
                ))}
              </div>
            </Card>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex justify-end"><Button className="!px-8 !text-lg" onClick={() => setAsking(true)}>Submit quiz</Button></div>
      {asking && <Confirm title="Submit the quiz?" text={done < data.questions.length ? `${data.questions.length - done} questions have no answer.` : 'All questions are answered.'} action="Submit quiz" kind="main" onConfirm={submit} onClose={() => setAsking(false)} />}
    </div>
  );
}
