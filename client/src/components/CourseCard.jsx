import { Briefcase, Clock, Layers, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { imageUrl } from '../services/api.js';
import { styleOf } from '../utils/categories.js';
import { fee, money, niceDate } from '../utils/format.js';
import Doodle from './Doodle.jsx';
import { Avatar, Badge, Stars } from './ui.jsx';

// Course picture: the uploaded thumbnail, or a gradient track with the doodle of the category
export function CourseCover({ course, height = 148, doodleSize = 118 }) {
  const { from, to, doodle } = styleOf(course.category);
  return (
    <div className="relative grid place-items-end overflow-hidden rounded-[18px]" style={{ height, background: `linear-gradient(125deg,${from},${to})` }}>
      {course.thumbnail ? (
        <img src={imageUrl(course.thumbnail)} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <>
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 150" preserveAspectRatio="none" fill="none" aria-hidden="true">
            {[0, 14, 28, 42].map((gap) => <path key={gap} d={`M-10 ${60 + gap} C 70 ${10 + gap}, 130 ${140 + gap}, 210 ${92 + gap} S 290 ${40 + gap}, 320 ${50 + gap}`} stroke="#fff" strokeOpacity="0.3" strokeWidth="2.500" />)}
          </svg>
          <Doodle name={doodle} size={doodleSize} className="mr-3 [--line:#1b1147]" />
        </>
      )}
      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-[#1b1147]">{course.category}</span>
    </div>
  );
}

export function CourseCard({ course, to = `/courses/${course._id}`, children }) {
  return (
    <article className="glass glow flex flex-col p-3" style={{ '--glow': styleOf(course.category).to }}>
      <CourseCover course={course} />
      <div className="flex flex-1 flex-col gap-2 px-2 pb-1.5 pt-3.5">
        <h3 className="text-xl"><Link to={to} className="after:absolute after:inset-0 after:rounded-3xl hover:text-brand">{course.title}</Link></h3>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-soft">
          <span className="inline-flex items-center gap-1"><Clock size={15} aria-hidden="true" />{course.duration}</span>
          <span className="inline-flex items-center gap-1"><Layers size={15} aria-hidden="true" />{course.level}</span>
          {course.studentCount !== undefined && <span className="inline-flex items-center gap-1"><Users size={15} aria-hidden="true" />{course.studentCount}</span>}
          <Stars value={course.ratingAverage} count={course.ratingCount} />
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="flex min-w-0 items-center gap-2 text-sm font-semibold"><Avatar user={course.trainer} size={28} /><span className="truncate">{course.trainer?.name}</span></span>
          <strong className="font-display text-xl">{fee(course.fee)}</strong>
        </div>
        {children && <div className="relative z-10">{children}</div>}
      </div>
    </article>
  );
}

export const payText = ({ payType, amount }) => ({ stipend: `${money(amount)} per month`, fee: `${money(amount)} program fee`, unpaid: 'Unpaid' })[payType];

export function InternshipCard({ item, to = `/internships/${item._id}`, children }) {
  return (
    <article className="glass glow flex flex-col gap-3 p-5" style={{ '--glow': '#ff8a2a' }}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl"><Link to={to} className="after:absolute after:inset-0 after:rounded-3xl hover:text-brand">{item.title}</Link></h3>
          <p className="text-sm text-soft">{item.domain}</p>
        </div>
        <Doodle name="bag" size={64} className="z-10" />
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">
        <span className="inline-flex items-center gap-1 capitalize"><MapPin size={15} aria-hidden="true" />{item.mode}{item.location && `, ${item.location}`}</span>
        <span className="inline-flex items-center gap-1"><Briefcase size={15} aria-hidden="true" />{item.durationWeeks} weeks</span>
      </p>
      <div className="flex flex-wrap gap-1.5">{item.skills?.slice(0, 4).map((skill) => <Badge key={skill}>{skill}</Badge>)}</div>
      <div className="mt-auto flex items-end justify-between gap-2 pt-1">
        <strong className="font-display text-lg">{payText(item)}</strong>
        <span className="text-right text-sm text-soft">Apply by {niceDate(item.lastDate)}</span>
      </div>
      {children && <div className="relative z-10">{children}</div>}
    </article>
  );
}
