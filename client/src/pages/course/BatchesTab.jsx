import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FormModal } from '../../components/Form.jsx';
import { Button, Card, Confirm, Empty, Load } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';
import { niceDate } from '../../utils/format.js';

const FIELDS = [
  { name: 'name', label: 'Name', required: true, placeholder: 'Morning batch' },
  { name: 'startDate', label: 'Start date', type: 'date', required: true, half: true },
  { name: 'endDate', label: 'End date', type: 'date', required: true, half: true },
  { name: 'timing', label: 'Timing', required: true, half: true, placeholder: 'Mon to Fri, 7:30 AM' },
  { name: 'seatLimit', label: 'Seats', type: 'number', min: 1, max: 1000, required: true, half: true, value: 30 },
];

export default function BatchesTab({ course }) {
  const toast = useToast();
  const state = useFetch(`/courses/${course._id}/batches`);
  const [edit, setEdit] = useState(null); // {} = new batch
  const [remove, setRemove] = useState(null);
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={Plus} onClick={() => setEdit({})}>New batch</Button></div>
      <Load state={state}>
        {(list) => list.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((batch) => (
              <Card key={batch._id} glow="#16bfe8">
                <div className="flex items-start justify-between gap-2"><h2 className="text-xl">{batch.name}</h2><span className="flex"><Button size="sm" kind="ghost" icon={Pencil} aria-label={`Edit ${batch.name}`} onClick={() => setEdit(batch)} /><Button size="sm" kind="ghost" icon={Trash2} aria-label={`Delete ${batch.name}`} onClick={() => setRemove(batch)} /></span></div>
                <p>{batch.timing}</p>
                <p className="text-soft">{niceDate(batch.startDate)} to {niceDate(batch.endDate)}</p>
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-violet/20"><div className="h-full rounded-full bg-gradient-to-r from-[#16bfe8] to-[#4f35e0]" style={{ width: `${(batch.seatsTaken / batch.seatLimit) * 100}%` }} /></div>
                <p className="mt-1 text-sm font-semibold">{batch.seatsTaken} of {batch.seatLimit} seats taken</p>
              </Card>
            ))}
          </div>
        ) : <Card><Empty doodle="clock" title="No batches yet" text="Students choose a batch when they enroll, so create at least one." /></Card>}
      </Load>
      {edit && <FormModal title={edit._id ? 'Edit batch' : 'New batch'} initial={edit} fields={FIELDS} onClose={() => setEdit(null)} onSubmit={async (values) => { if (edit._id) await api.put(`/batches/${edit._id}`, values); else await api.post(`/courses/${course._id}/batches`, values); toast.success('Batch saved.'); state.reload(); }} />}
      {remove && <Confirm title={`Delete ${remove.name}?`} text="This works only when no student is linked to the batch." onClose={() => setRemove(null)} onConfirm={async () => { await api.delete(`/batches/${remove._id}`); state.reload(); }} />}
    </>
  );
}
