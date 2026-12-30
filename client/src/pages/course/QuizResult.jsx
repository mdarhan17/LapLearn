import { Check, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Alert, Button, Card, Load } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';

export default function QuizResult() {
  const { attemptId } = useParams();
  const state = useFetch(`/attempts/${attemptId}`);
  useTitle('Quiz result');
  return (
    <Load state={state}>
      {({ attempt, quiz, questions, student, showAnswers }) => (
        <div className="mx-auto max-w-3xl">
          <Card className="mb-5 flex flex-wrap items-center gap-5 sm:!p-7" style={{ boxShadow: `0 24px 60px -24px ${attempt.passed ? '#12a150' : '#ff8a2a'}` }}>
            <Doodle name={attempt.passed ? 'trophy' : 'bulb'} size={130} mood={attempt.passed ? 'smile' : 'happy'} />
            <div className="min-w-0 flex-1 basis-56">
              <h1 className="text-3xl font-extrabold">{quiz.title}</h1>
              <p className="text-soft">{student.name}, attempt {attempt.attemptNo}</p>
              <p className="mt-2 font-display text-5xl font-extrabold text-brand">{attempt.percent}%</p>
              <p className="font-semibold">{attempt.status === 'expired' ? 'The time was over before the quiz was submitted.' : `${attempt.score} of ${questions.length} right. ${attempt.passed ? 'Passed!' : `You need ${quiz.passPercent}% to pass.`}`}</p>
            </div>
            <Button kind="soft" to={`/app/courses/${quiz.course}/quizzes`}>All quizzes</Button>
          </Card>
          {!showAnswers && <div className="mb-5"><Alert tone="info">The right answers are shown after you pass or use your last attempt.</Alert></div>}
          <ol className="grid gap-4">
            {questions.map((question, i) => (
              <li key={i}>
                <Card>
                  <h2 className="mb-3 flex items-start gap-2 text-lg"><span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full text-white ${question.isRight ? 'bg-[#0b7a3b]' : 'bg-[#c4124f]'}`}>{question.isRight ? <Check size={17} aria-label="Right" /> : <X size={17} aria-label="Wrong" />}</span>{i + 1}. {question.text}</h2>
                  <ul className="grid gap-1.5">
                    {question.options.map((option, j) => {
                      const right = question.correct === j;
                      const chosen = question.chosen === j;
                      return <li key={j} className={`rounded-2xl border-2 px-4 py-2.5 ${right || (chosen && question.isRight) ? 'border-leaf bg-leaf/15' : chosen ? 'border-ruby bg-ruby/12' : 'border-transparent bg-violet/8'}`}>{option}{chosen && <strong> (your answer)</strong>}{right && !chosen && <strong> (right answer)</strong>}</li>;
                    })}
                  </ul>
                  {question.chosen === -1 && <p className="mt-2 text-sm text-soft">No answer</p>}
                  {question.explanation && <p className="mt-3 rounded-2xl bg-orange/15 px-4 py-2.5">{question.explanation}</p>}
                </Card>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Load>
  );
}
