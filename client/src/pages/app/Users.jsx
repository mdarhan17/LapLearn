import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FormModal } from '../../components/Form.jsx';
import { Button, Card, Confirm, Empty, FileLink, Load, Modal, PageHead, Pagination, Person, SearchBox, Select, Status, Table } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { money, niceDate } from '../../utils/format.js';

const PASSWORD_HINT = 'At least 8 characters, with a letter and a number';

function UserInfo({ id, onClose }) {
  const state = useFetch(`/admin/users/${id}`);
  return (
    <Modal wide title="User details" onClose={onClose}>
      <Load state={state}>
        {({ user, enrollments, applications, certificates, payments }) => (
          <div className="grid gap-5">
            <Person user={user} text={user.email} size={60} />
            <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">{[['Role', user.role], ['Phone', user.phone], ['College', user.college], ['Department', user.department], ['Year', user.year], ['Register number', user.usn], ['Expertise', user.expertise], ['Skills', user.skills?.join(', ')], ['Joined', niceDate(user.createdAt)]].filter(([, v]) => v).map(([name, value]) => <div key={name}><dt className="inline text-soft">{name}: </dt><dd className="inline font-semibold">{value}</dd></div>)}</dl>
            {user.resume && <div><FileLink file={user.resume} /></div>}
            {user.role === 'student' && (
              <>
                <section><h3 className="text-lg">Courses</h3><ul className="row-line">{enrollments.map((e) => <li key={e._id} className="flex flex-wrap justify-between gap-2 py-2"><span>{e.course?.title}, {e.batch?.name}</span><span className="flex items-center gap-2"><strong>{e.percent}%</strong><Status value={e.status} /></span></li>)}</ul>{!enrollments.length && <p className="text-soft">No courses</p>}</section>
                <section><h3 className="text-lg">Internships</h3><ul className="row-line">{applications.map((a) => <li key={a._id} className="flex justify-between py-2"><span>{a.internship?.title}</span><Status value={a.status} /></li>)}</ul>{!applications.length && <p className="text-soft">No applications</p>}</section>
                <p className="text-soft">{certificates.length} certificates. Paid {money(payments.reduce((s, p) => s + p.paid, 0))} of {money(payments.reduce((s, p) => s + p.amount, 0))}.</p>
              </>
            )}
          </div>
        )}
      </Load>
    </Modal>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const toast = useToast();
  const [params] = useSearchParams();
  const [filters, setFilters] = useState({ search: params.get('search') || '', role: params.get('role') || '', active: '', page: 1 });
  const [open, setOpen] = useState(null); // { kind: 'new' | 'info' | 'active' | 'password', user }
  const state = useFetch('/admin/users', { ...filters, search: useDebounce(filters.search) });
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));
  const close = () => setOpen(null);
  const done = (text) => { toast.success(text); state.reload(); };

  const columns = [
    ['Name', (row) => <button type="button" onClick={() => setOpen({ kind: 'info', user: row })} className="max-w-full hover:text-brand"><Person user={row} text={row.email} /></button>],
    ['Role', (row) => <span className="capitalize">{row.role}</span>],
    ['College', (row) => row.college || '-'],
    ['Joined', (row) => niceDate(row.createdAt)],
    ['Account', (row) => <Status value={row.isActive ? 'active' : 'inactive'} />],
    ['Actions', (row) => (row._id === me._id || row.isOwner ? <span className="text-sm text-soft">Protected</span> : <span className="flex flex-wrap justify-end gap-1 md:justify-start"><Button size="sm" kind="soft" onClick={() => setOpen({ kind: 'active', user: row })}>{row.isActive ? 'Deactivate' : 'Activate'}</Button><Button size="sm" kind="ghost" onClick={() => setOpen({ kind: 'password', user: row })}>New password</Button></span>)],
  ];
  return (
    <>
      <PageHead title="Users" text="Students register on their own. You create the trainer accounts." doodle="lappy"><Button icon={Plus} onClick={() => setOpen({ kind: 'new' })}>New trainer</Button></PageHead>
      <Card>
        <div className="mb-3 flex flex-wrap gap-2.5">
          <SearchBox value={filters.search} onChange={set('search')} placeholder="Search name, email, college or USN" />
          <Select label="Role" value={filters.role} onChange={set('role')} options={[['', 'All roles'], ['student', 'Students'], ['trainer', 'Trainers'], ['admin', 'Admins']]} />
          <Select label="Account" value={filters.active} onChange={set('active')} options={[['', 'All accounts'], ['true', 'Active'], ['false', 'Inactive']]} />
        </div>
        <Load state={state}>{(data) => <><Table columns={columns} rows={data.items} empty={<Empty doodle="cone" title="Nobody found" text="Try another search." />} /><Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} /></>}</Load>
      </Card>

      {open?.kind === 'info' && <UserInfo id={open.user._id} onClose={close} />}
      {open?.kind === 'new' && <FormModal title="New trainer" submitText="Create trainer" onClose={close} onSubmit={async (v) => { await api.post('/admin/trainers', v); done('Trainer created.'); }} fields={[{ name: 'name', label: 'Full name', required: true }, { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'off' }, { name: 'password', label: 'First password', type: 'password', required: true, autoComplete: 'new-password', hint: `${PASSWORD_HINT}. The trainer can change it later.` }, { name: 'expertise', label: 'Expertise' }, { name: 'bio', label: 'About', type: 'textarea' }]} />}
      {open?.kind === 'password' && <FormModal title={`New password for ${open.user.name}`} submitText="Save password" onClose={close} onSubmit={async (v) => { await api.put(`/admin/users/${open.user._id}/password`, v); done('New password saved.'); }} fields={[{ name: 'password', label: 'New password', type: 'password', required: true, autoComplete: 'new-password', hint: PASSWORD_HINT }]} />}
      {open?.kind === 'active' && <Confirm title={`${open.user.isActive ? 'Deactivate' : 'Activate'} ${open.user.name}?`} text={open.user.isActive ? 'This person is logged out now and cannot log in. No data is deleted.' : 'This person can log in again.'} action={open.user.isActive ? 'Deactivate' : 'Activate'} kind={open.user.isActive ? 'bad' : 'main'} onClose={close} onConfirm={async () => { await api.put(`/admin/users/${open.user._id}/active`, { isActive: !open.user.isActive }); done('Account updated.'); }} />}
    </>
  );
}
