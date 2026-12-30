import { useState } from 'react';
import { FormModal } from '../../components/Form.jsx';
import { Button, Card, Chips, Empty, Load, PageHead, Pagination, Person, SearchBox, Status, Table } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api from '../../services/api.js';
import { niceDate } from '../../utils/format.js';

export default function Enrollments() {
  const toast = useToast();
  const [filters, setFilters] = useState({ search: '', status: 'pending', page: 1 });
  const [rejecting, setRejecting] = useState(null);
  const state = useFetch('/enrollments', { ...filters, search: useDebounce(filters.search) });
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));

  const approve = async (row) => {
    try {
      await api.put(`/enrollments/${row._id}/approve`);
      toast.success(`${row.student.name} is approved.`);
    } catch (error) {
      toast.error(error.message);
    }
    state.reload();
  };
  const columns = [
    ['Student', (row) => <Person user={row.student} text={row.student?.college || row.student?.email} />],
    ['Course', (row) => row.course?.title],
    ['Batch', (row) => <span>{row.batch?.name}<span className="block text-sm text-soft">{row.batch?.seatsTaken} of {row.batch?.seatLimit} seats</span></span>],
    ['Requested', (row) => niceDate(row.createdAt)],
    ['Status', (row) => <Status value={row.status} />],
    ['Actions', (row) => <span className="flex gap-1.5">{row.status === 'pending' && <Button size="sm" onClick={() => approve(row)}>Approve</Button>}{['pending', 'approved'].includes(row.status) && <Button size="sm" kind="soft" onClick={() => setRejecting(row)}>{row.status === 'pending' ? 'Reject' : 'Remove'}</Button>}</span>],
  ];
  return (
    <>
      <PageHead title="Enrollments" text="Approve a request to give the student a seat in the batch." doodle="clock" />
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2.5"><SearchBox value={filters.search} onChange={set('search')} placeholder="Search students" /><Chips label="Status" value={filters.status} onChange={set('status')} options={[['pending', 'Waiting'], ['approved', 'Approved'], ['completed', 'Completed'], ['rejected', 'Rejected'], ['', 'All']]} /></div>
        <Load state={state}>{(data) => <><Table columns={columns} rows={data.items} empty={<Empty doodle="trophy" title="Nothing here" text="New requests appear here." />} /><Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} /></>}</Load>
      </Card>
      {rejecting && <FormModal title={rejecting.status === 'pending' ? 'Reject request' : 'Remove from the batch'} submitText={rejecting.status === 'pending' ? 'Reject' : 'Remove'} onClose={() => setRejecting(null)} intro={<p className="mb-4 text-soft">{rejecting.student.name}, {rejecting.course.title}</p>} fields={[{ name: 'reason', label: 'Reason', type: 'textarea', hint: 'The student can read this.' }]} onSubmit={async (values) => { await api.put(`/enrollments/${rejecting._id}/reject`, values); toast.success('Enrollment updated.'); state.reload(); }} />}
    </>
  );
}
