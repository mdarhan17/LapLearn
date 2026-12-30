// Optional AI study helper. This tab is hidden when the server has no API key.
import { Send } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Alert, Card } from '../../components/ui.jsx';
import api from '../../services/api.js';

export default function AiHelper({ course }) {
  const [question, setQuestion] = useState('');
  const [talk, setTalk] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ask = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.post(`/ai/courses/${course._id}/ask`, { question });
      setTalk((old) => [...old, { question, ...data }]);
      setQuestion('');
    } catch (problem) {
      setError(problem.message);
    }
    setBusy(false);
  };
  return (
    <Card className="grid gap-4">
      <div className="flex items-center gap-4"><Doodle name="robot" size={92} running={busy} /><div><h2 className="text-2xl">Ask the lessons</h2><p className="text-soft">Answers come only from the lessons of this course. AI can make mistakes, so open the lesson to check.</p></div></div>
      <ul className="grid gap-4" aria-live="polite">
        {talk.map((item, i) => (
          <li key={i} className="grid gap-2">
            <p className="ml-auto max-w-[85%] rounded-[20px] rounded-br-md bg-gradient-to-br from-[#4f35e0] to-[#8a2be2] px-4 py-2.5 text-white">{item.question}</p>
            <div className="max-w-[90%] rounded-[20px] rounded-bl-md bg-violet/12 px-4 py-3"><p className="whitespace-pre-line">{item.answer}</p>{item.sources.length > 0 && <p className="mt-2 text-sm">From: {item.sources.map((s, n) => <span key={s._id}>{n > 0 && ', '}<Link className="link" to={`/app/courses/${course._id}/lessons/${s._id}`}>{s.title}</Link></span>)}</p>}{item.left !== undefined && <p className="mt-1 text-sm text-soft">{item.left} questions left today</p>}</div>
          </li>
        ))}
      </ul>
      <Alert>{error}</Alert>
      <form onSubmit={ask} className="flex gap-2"><input className="input" value={question} onChange={(e) => setQuestion(e.target.value)} required minLength={5} maxLength={600} placeholder="What does useState return?" aria-label="Your question" /><button type="submit" className="btn btn-main btn-icon shrink-0" aria-label="Ask" disabled={busy}><Send size={18} /></button></form>
    </Card>
  );
}
