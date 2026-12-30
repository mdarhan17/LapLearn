import { Download, Share2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Badge, Button, Card, Confirm, Empty, Load, PageHead, Pagination, SearchBox, Status, Table } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useDebounce } from '../../hooks/useSmall.js';
import api, { download } from '../../services/api.js';
import { niceDate } from '../../utils/format.js';

export default function Certificates() {
  const { user } = useAuth();
  const toast = useToast();
  const isStudent = user.role === 'student';
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [ask, setAsk] = useState(null);
  const state = useFetch('/certificates', { search: useDebounce(search), page });

  const save = (item) => download(`/certificates/${item._id}/pdf`).catch((error) => toast.error(error.message));
  const share = async (item) => {
    const url = `${window.location.origin}/verify/${item.certificateId}`;
    try {
      if (navigator.share) await navigator.share({ title: item.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') toast.error(`Copy this link: ${url}`);
    }
  };

  const columns = [
    ['Student', (row) => <strong>{row.studentName}</strong>],
    ['Title', (row) => row.title],
    ['ID', (row) => <Link className="link" to={`/verify/${row.certificateId}`}>{row.certificateId}</Link>],
    ['Date', (row) => niceDate(row.issuedAt)],
    ['Status', (row) => <Status value={row.revoked ? 'revoked' : 'active'}>{row.revoked ? 'Cancelled' : 'Valid'}</Status>],
    ['Actions', (row) => <span className="flex gap-1.5">{!row.revoked && <Button size="sm" kind="soft" icon={Download} aria-label="Download PDF" onClick={() => save(row)} />}{user.role === 'admin' && <Button size="sm" kind="ghost" onClick={() => setAsk(row)}>{row.revoked ? 'Make valid' : 'Cancel'}</Button>}</span>],
  ];

  return (
    <>
      <PageHead title="Certificates" text={isStudent ? 'Your medals. Each one has a QR code that anyone can check.' : 'All certificates that were issued.'} doodle="trophy" mood="smile" />
      {!isStudent && <Card className="mb-5 !p-3"><SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search name, title or ID" /></Card>}
      <Load state={state}>
        {(data) => (
          <>
            {!isStudent ? <Card><Table columns={columns} rows={data.items} empty={<Empty doodle="scroll" title="No certificates" text="They appear here when students finish." />} /></Card> : data.items.length ? (
              <div className="grid gap-5 md:grid-cols-2">
                {data.items.map((item) => (
                  <Card key={item._id} glow="#ffc93c" className="relative overflow-hidden">
                    <span className="absolute inset-x-0 top-0 h-2" style={{ background: 'linear-gradient(90deg,#4f35e0 25%,#8b5cf6 25% 50%,#e83e9c 50% 75%,#ff8a2a 75%)' }} />
                    <div className="mt-2 flex items-start gap-4">
                      <Doodle name="scroll" size={92} />
                      <div className="min-w-0"><Badge>{item.type === 'course' ? 'Course' : 'Internship'}</Badge><h2 className="mt-1 text-2xl">{item.title}</h2><p className="text-soft">{niceDate(item.issuedAt)}</p><p className="break-all text-sm font-semibold">{item.certificateId}</p></div>
                    </div>
                    {item.revoked ? <p className="mt-4"><Status value="revoked">Cancelled</Status></p> : <div className="mt-4 flex flex-wrap gap-2"><Button size="sm" icon={Download} onClick={() => save(item)}>Download PDF</Button><Button size="sm" kind="soft" icon={Share2} onClick={() => share(item)}>Share</Button><Button size="sm" kind="ghost" to={`/verify/${item.certificateId}`}>Public page</Button></div>}
                  </Card>
                ))}
              </div>
            ) : <Card><Empty doodle="trophy" title="No certificate yet" text="Finish all laps of a course, then claim it on the Finish line tab."><Button to="/app/courses">Open my courses</Button></Empty></Card>}
            <Pagination page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )}
      </Load>
      {ask && <Confirm title={ask.revoked ? 'Make this certificate valid again?' : 'Cancel this certificate?'} text={ask.revoked ? 'The public page will show it as valid.' : 'The public page will say that it is not valid.'} action={ask.revoked ? 'Make valid' : 'Cancel certificate'} kind={ask.revoked ? 'main' : 'bad'} onClose={() => setAsk(null)} onConfirm={async () => { await api.put(`/certificates/${ask._id}/revoked`, { revoked: !ask.revoked }); state.reload(); }} />}
    </>
  );
}
