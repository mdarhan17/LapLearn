import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { payText } from '../../components/CourseCard.jsx';
import Doodle from '../../components/Doodle.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Badge, Button, Card, Load, Person } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { niceDate } from '../../utils/format.js';

export default function InternshipDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [applying, setApplying] = useState(false);
  const state = useFetch(`/public/internships/${id}`);
  useTitle(state.data?.title || 'Internship');

  const apply = async (values) => {
    const { data } = await api.post(`/internships/${id}/apply`, values);
    toast.success('Application sent. Good luck!');
    navigate(`/app/applications/${data._id}`);
  };

  return (
    <Load state={state}>
      {(item) => {
        const left = Math.max(0, item.seats - item.seatsTaken);
        const closed = item.status !== 'open' || new Date(item.lastDate) < new Date();
        const facts = [['Payment', payText(item)], ['Duration', `${item.durationWeeks} weeks`], ['Mode', <span key="m" className="capitalize">{item.mode}{item.location && `, ${item.location}`}</span>], ['Seats left', `${left} of ${item.seats}`], ['Apply by', niceDate(item.lastDate)]];
        return (
          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
            <div className="grid content-start gap-7">
              <header className="flex items-start gap-4">
                <Doodle name="bag" size={110} />
                <div><h1 className="text-4xl font-extrabold sm:text-5xl">{item.title}</h1><p className="mt-1 text-lg text-soft">{item.domain} internship</p></div>
              </header>
              <p className="max-w-2xl whitespace-pre-line text-lg">{item.description}</p>
              {item.skills.length > 0 && <section><h2 className="mb-3 text-2xl">Skills you need or will learn</h2><div className="flex flex-wrap gap-2">{item.skills.map((skill) => <Badge key={skill}>{skill}</Badge>)}</div></section>}
              <section><h2 className="mb-3 text-2xl">Your mentor</h2><Card glow><Person user={item.mentor} text={item.mentor.expertise} size={56} /><p className="mt-3 text-soft">{item.mentor.bio}</p></Card></section>
            </div>
            <Card className="grid gap-4 self-start lg:sticky lg:top-24">
              <dl className="row-line">{facts.map(([name, value]) => <div key={name} className="flex justify-between gap-4 py-2.5"><dt className="text-soft">{name}</dt><dd className="text-right font-semibold">{value}</dd></div>)}</dl>
              {closed ? <Button disabled>Applications are closed</Button> : !user ? <Button onClick={() => navigate('/login', { state: { from: pathname } })}>Log in to apply</Button> : user.role === 'student' ? <Button onClick={() => setApplying(true)}>Apply now</Button> : <Button kind="soft" to="/app/internships">Manage in the app</Button>}
            </Card>
            {applying && (
              <FormModal
                title={`Apply for ${item.title}`}
                submitText="Send application"
                onClose={() => setApplying(false)}
                onSubmit={apply}
                fields={[
                  { name: 'note', label: 'Why do you want this internship?', type: 'textarea', required: true, hint: 'Two or three sentences are enough.' },
                  { name: 'file', label: 'Resume', type: 'file', accept: '.pdf,.doc,.docx', required: !user.resume, hint: user.resume ? `Leave empty to use ${user.resume.originalName} from your profile.` : 'PDF or Word, up to 5 MB' },
                ]}
              />
            )}
          </div>
        );
      }}
    </Load>
  );
}
