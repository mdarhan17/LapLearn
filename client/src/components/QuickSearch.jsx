// Extra feature: quick search for pages, courses, quizzes, internships and users
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useSmall.js';
import { COMMON, MENUS } from '../layouts/menu.js';
import { Badge, Modal } from './ui.jsx';

export default function QuickSearch({ onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [active, setActive] = useState(0);
  const query = useDebounce(text.trim(), 250);
  const { data } = useFetch(query.length > 1 ? '/search' : null, { q: query });

  const pages = [...MENUS[user.role].flatMap(([, items]) => items), ...COMMON]
    .filter(([, title]) => title.toLowerCase().includes(text.trim().toLowerCase()))
    .map(([link, title]) => ({ id: link, title, kind: 'Page', link }));
  const list = [...pages.slice(0, text ? 4 : 8), ...(query.length > 1 && data ? data : [])];

  const open = (item) => {
    onClose();
    navigate(item.link);
  };
  const onKey = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((old) => (old + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(1, list.length));
    }
    if (event.key === 'Enter' && list[active]) open(list[active]);
  };
  return (
    <Modal title="Quick search" onClose={onClose}>
      <input autoFocus className="input" value={text} onChange={(e) => { setText(e.target.value); setActive(0); }} onKeyDown={onKey} placeholder="Type a page, course or internship" aria-label="Search" />
      <ul className="mt-3 grid gap-1">
        {list.map((item, index) => (
          <li key={item.id}>
            <button type="button" onClick={() => open(item)} onMouseEnter={() => setActive(index)} className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left font-semibold ${index === active ? 'bg-violet/20' : ''}`}>
              <span className="min-w-0 flex-1 truncate">{item.title}</span>
              <Badge tone={item.kind === 'Page' ? 'plain' : 'info'}>{item.kind}</Badge>
            </button>
          </li>
        ))}
        {!list.length && <li className="py-6 text-center text-soft">Nothing matches. Try another word.</li>}
      </ul>
    </Modal>
  );
}
