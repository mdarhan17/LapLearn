import { Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { InternshipCard } from '../../components/CourseCard.jsx';
import { FormModal } from '../../components/Form.jsx';
import { Button, Card, Empty, Load, PageHead, Pagination, SearchBox, Select, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api from '../../services/api.js';

const fields = (trainers) => [
  { name: 'title', label: 'Role', required: true, half: true, placeholder: 'MERN Stack Developer' },
  { name: 'domain', label: 'Domain', required: true, half: true, placeholder: 'Web Development' },
  { name: 'description', label: 'Description', type: 'textarea', required: true },
  { name: 'skills', label: 'Skills', hint: 'Separate with commas' },
  ...(trainers ? [{ name: 'mentor', label: 'Mentor', type: 'select', required: true, options: trainers.map((t) => [t._id, t.name]) }] : []),
  { name: 'mode', label: 'Mode', type: 'select', required: true, half: true, options: [['online', 'Online'], ['offline', 'Offline'], ['hybrid', 'Hybrid']], value: 'online' },
  { name: 'location', label: 'Location', half: true, showIf: (v) => v.mode !== 'online' },
  { name: 'durationWeeks', label: 'Duration in weeks', type: 'number', min: 1, required: true, half: true, value: 8 },
  { name: 'seats', label: 'Seats', type: 'number', min: 1, required: true, half: true, value: 5 },
  { name: 'payType', label: 'Payment', type: 'select', required: true, half: true, options: [['unpaid', 'Unpaid'], ['stipend', 'Stipend for the intern'], ['fee', 'Fee paid by the intern']], value: 'unpaid' },
  { name: 'amount', label: 'Amount in rupees', type: 'number', min: 1, required: true, half: true, showIf: (v) => v.payType !== 'unpaid', hint: 'Stipend per month, or one-time fee' },
  { name: 'lastDate', label: 'Last date to apply', type: 'date', required: true, half: true },
  { name: 'status', label: 'Status', type: 'select', required: true, half: true, options: [['open', 'Open'], ['draft', 'Draft'], ['closed', 'Closed']], value: 'open' },
];

export default function ManageInternships() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user.role === 'admin';
  const [filters, setFilters] = useState({ search: '', status: '', page: 1 });
  const [editing, setEditing] = useState(null); // {} = new internship
  const search = useDebounce(filters.search);
  const state = useFetch('/internships', { ...filters, search });
  const { data: trainers } = useFetch(isAdmin ? '/admin/trainer-options' : null);
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));

  const save = async (values) => {
    // The last date counts until the end of that day.
    if (values.lastDate) values.lastDate = new Date(new Date(values.lastDate).setHours(23, 59, 0, 0)).toISOString();
    if (editing._id) await api.put(`/internships/${editing._id}`, values);
    else await api.post('/internships', values);
    toast.success('Internship saved.');
    state.reload();
  };
  return (
    <>
      <PageHead title="Internships" text="Create roles, set seats and see who applied." doodle="bag"><Button icon={Plus} disabled={isAdmin && !trainers} onClick={() => setEditing({})}>New internship</Button></PageHead>
      <Card className="mb-5 flex flex-wrap gap-2.5 !p-3">
        <SearchBox value={filters.search} onChange={set('search')} placeholder="Search roles" />
        <Select label="Status" value={filters.status} onChange={set('status')} options={[['', 'All'], ['open', 'Open'], ['draft', 'Draft'], ['closed', 'Closed']]} />
      </Card>
      <Load state={state}>
        {(data) => (
          <>
            {data.items.length ? (
              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {data.items.map((item) => (
                  <InternshipCard key={item._id} item={item}>
                    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hair)] pt-3">
                      <Status value={item.status} /><span className="text-sm text-soft">{item.seatsTaken} of {item.seats} seats</span>
                      <span className="ml-auto flex gap-2"><Button size="sm" kind="soft" to={`/app/applications?internship=${item._id}`}>{item.applicationCount} applied</Button><Button size="sm" kind="soft" icon={Pencil} aria-label={`Edit ${item.title}`} onClick={() => setEditing(item)} /></span>
                    </div>
                  </InternshipCard>
                ))}
              </div>
            ) : <Card><Empty doodle="bag" title="No internship found" text="Create the first one, or change the filter." /></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
          </>
        )}
      </Load>
      {editing && <FormModal wide title={editing._id ? 'Edit internship' : 'New internship'} initial={{ ...editing, mentor: editing.mentor?._id }} fields={fields(isAdmin ? trainers : null)} onSubmit={save} onClose={() => setEditing(null)} />}
    </>
  );
}
