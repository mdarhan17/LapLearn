import { Plus, Receipt } from 'lucide-react';
import { useState } from 'react';
import { FormModal } from '../../components/Form.jsx';
import { Alert, Button, Card, Empty, Load, PageHead, Pagination, Person, SearchBox, Select, Status } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api, { download } from '../../services/api.js';
import { money, niceDate } from '../../utils/format.js';

export default function Payments() {
  const { user } = useAuth();
  const toast = useToast();
  const isAdmin = user.role === 'admin';
  const [filters, setFilters] = useState({ search: '', state: '', page: 1 });
  const [paying, setPaying] = useState(null);
  const state = useFetch('/payments', { ...filters, search: useDebounce(filters.search) });
  const set = (name) => (value) => setFilters((old) => ({ ...old, page: 1, [name]: value }));

  const record = async (values) => {
    await api.post(`/payments/${paying._id}/entries`, values);
    toast.success('Payment recorded.');
    state.reload();
  };
  return (
    <>
      <PageHead title="Payments" text={isAdmin ? 'Record each amount you receive. A receipt is created for it.' : 'Your fees, payments and receipts.'} doodle="coin" />
      {!isAdmin && <div className="mb-5"><Alert tone="info">Online payment is not available in this version. Pay at the office, and the admin records it here.</Alert></div>}
      <Card className="mb-5 flex flex-wrap gap-2.5 !p-3">
        {isAdmin && <SearchBox value={filters.search} onChange={set('search')} placeholder="Search student or course" />}
        <Select label="State" value={filters.state} onChange={set('state')} options={[['', 'All'], ['due', 'With balance'], ['paid', 'Fully paid']]} />
      </Card>
      <Load state={state}>
        {(data) => (
          <>
            <div className="mb-5 grid gap-4 sm:grid-cols-3">
              {[['Total fees', data.sum.amount, '#8b5cf6'], ['Paid', data.sum.paid, '#12a150'], ['Balance', data.sum.amount - data.sum.paid, '#ff8a2a']].map(([name, value, color]) => <Card key={name} glow={color}><span className="text-soft">{name}</span><strong className="block font-display text-3xl">{money(value)}</strong></Card>)}
            </div>
            <div className="grid gap-4">
              {data.items.map((item) => (
                <Card key={item._id}>
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                    <div className="min-w-0 flex-1 basis-56">{isAdmin ? <Person user={item.student} text={item.title} /> : <strong className="text-lg">{item.title}</strong>}</div>
                    <p className="text-sm"><span className="text-soft">Fee</span> <strong>{money(item.amount)}</strong><br /><span className="text-soft">Paid</span> <strong>{money(item.paid)}</strong></p>
                    <Status value={item.balance > 0 ? 'due' : 'paid'}>{item.balance > 0 ? `${money(item.balance)} due` : 'Fully paid'}</Status>
                    {isAdmin && item.balance > 0 && <Button size="sm" icon={Plus} onClick={() => setPaying(item)}>Record payment</Button>}
                  </div>
                  {item.entries.length > 0 && (
                    <ul className="row-line mt-3 border-t border-[var(--hair)]">
                      {item.entries.map((entry) => (
                        <li key={entry.receiptNo} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                          <span><strong>{money(entry.amount)}</strong> by {entry.method}, {niceDate(entry.date)}{entry.reference && `, ref ${entry.reference}`}</span>
                          <Button size="sm" kind="ghost" icon={Receipt} onClick={() => download(`/payments/receipts/${entry.receiptNo}`).catch((e) => toast.error(e.message))}>Receipt</Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              ))}
            </div>
            {!data.items.length && <Card><Empty doodle="coin" title="No payments" text="A fee record is created when the admin approves a paid course." /></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={(page) => setFilters((old) => ({ ...old, page }))} />
          </>
        )}
      </Load>
      {paying && (
        <FormModal title="Record a payment" submitText="Save payment" onClose={() => setPaying(null)} onSubmit={record}
          intro={<p className="mb-4 text-soft">{paying.student.name}, {paying.title}. Balance: <strong className="text-ink">{money(paying.balance)}</strong></p>}
          fields={[
            { name: 'amount', label: 'Amount in rupees', type: 'number', min: 1, max: paying.balance, required: true, half: true, value: paying.balance },
            { name: 'method', label: 'Method', type: 'select', required: true, half: true, options: ['Cash', 'UPI', 'Bank transfer', 'Card', 'Cheque'] },
            { name: 'reference', label: 'Reference number', half: true },
            { name: 'date', label: 'Date', type: 'date', required: true, half: true, value: new Date() },
          ]}
        />
      )}
    </>
  );
}
