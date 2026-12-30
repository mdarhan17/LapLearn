import { Download } from 'lucide-react';
import { useState } from 'react';
import { Alert, Button, Card, Chips, Empty, Load, PageHead } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { download } from '../../services/api.js';
import { money, plural } from '../../utils/format.js';

const TYPES = [['students', 'Students'], ['enrollments', 'Enrollments'], ['attendance', 'Attendance'], ['quizzes', 'Quiz results'], ['internships', 'Internship progress'], ['revenue', 'Revenue']];

export default function Reports() {
  const toast = useToast();
  const [type, setType] = useState('students');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [busy, setBusy] = useState(false);
  // From the first second of the first day to the last second of the last day
  const range = { from: from && new Date(`${from}T00:00:00`).toISOString(), to: to && new Date(`${to}T23:59:59.999`).toISOString() };
  const wrong = from && to && from > to;
  const state = useFetch(wrong ? null : `/admin/reports/${type}`, range);

  const save = async () => {
    setBusy(true);
    const query = new URLSearchParams({ format: 'csv', ...Object.fromEntries(Object.entries(range).filter(([, v]) => v)) });
    await download(`/admin/reports/${type}?${query}`).catch((error) => toast.error(error.message));
    setBusy(false);
  };
  return (
    <>
      <PageHead title="Reports" text="Choose a report and a time range, then export it." doodle="chart"><Button icon={Download} busy={busy} disabled={Boolean(wrong)} onClick={save}>Export CSV</Button></PageHead>
      <Card className="mb-5 flex flex-wrap items-end gap-3 !p-4">
        <div className="basis-full"><Chips label="Report" value={type} onChange={setType} options={TYPES} /></div>
        <label className="text-sm font-semibold">From<input type="date" className="input mt-1" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="text-sm font-semibold">To<input type="date" className="input mt-1" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
        {(from || to) && <Button kind="ghost" onClick={() => { setFrom(''); setTo(''); }}>Clear dates</Button>}
      </Card>
      {wrong ? <Alert>The first date must be before the last date.</Alert> : (
        <Load state={state}>
          {({ columns, rows, total }) => (
            <Card>
              <p className="mb-2 text-soft">{plural(rows.length, 'row')}{total !== undefined && <>, total <strong className="text-ink">{money(total)}</strong></>}</p>
              {rows.length ? (
                <div className="max-h-[65vh] overflow-auto">
                  <table className="w-full whitespace-nowrap text-left text-sm">
                    <thead className="sticky top-0 bg-[var(--panel-strong)]"><tr>{columns.map((name) => <th key={name} scope="col" className="px-3 py-2.5 font-semibold">{name}</th>)}</tr></thead>
                    <tbody className="row-line">{rows.map((row, i) => <tr key={i} className="hover:bg-violet/10">{row.map((cell, j) => <td key={j} className="px-3 py-2">{cell === '' ? '-' : cell}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              ) : <Empty doodle="chart" title="No data in this range" text="Choose other dates." />}
            </Card>
          )}
        </Load>
      )}
    </>
  );
}
