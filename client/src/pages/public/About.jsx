import Doodle, { DOODLE_NAMES } from '../../components/Doodle.jsx';
import { Button, Card, PageHead } from '../../components/ui.jsx';
import brand from '../../config/brand.js';

const PARTS = [
  ['For students', 'lappy', 'Short lessons, live classes, quizzes and a trainer you can write to. You always see which lap you are on and what comes next.'],
  ['For trainers', 'pencil', 'One room for each course: material, sessions, attendance, assignments and doubts. Less copying, more teaching.'],
  ['For colleges', 'chart', 'Approvals, payments, certificates and reports in one place, with a clear role for every person.'],
];

export default function About() {
  return (
    <div className="grid gap-12">
      <div>
        <PageHead title={`About ${brand.name}`} text="A long course feels like a marathon. We turned it into laps." />
        <p className="max-w-2xl text-lg">
          {brand.name} breaks a course into small modules called laps. You finish one, catch your breath and start the next. When you are ready, you use the same skills in an internship with a mentor. At the end you hold a certificate that anyone can check.
        </p>
      </div>
      <div className="grid gap-5 md:grid-cols-3">
        {PARTS.map(([title, doodle, text]) => <Card key={title} glow="#e83e9c"><Doodle name={doodle} size={96} /><h2 className="mb-1 mt-2 text-2xl">{title}</h2><p className="text-soft">{text}</p></Card>)}
      </div>
      <section>
        <h2 className="text-3xl font-extrabold">Meet the team mascots</h2>
        <p className="mb-4 mt-1 text-soft">They watch your mouse. Click one to hear what it thinks.</p>
        <Card className="flex flex-wrap justify-center gap-x-5 gap-y-9 !pt-12">{DOODLE_NAMES.map((name) => <Doodle key={name} name={name} size={98} />)}</Card>
      </section>
      <div className="flex flex-wrap gap-3"><Button to="/courses">See courses</Button><Button kind="soft" to="/contact">Write to us</Button></div>
    </div>
  );
}
