import { BadgeCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import { Card, Loading, PageHead } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import { niceDate } from '../../utils/format.js';

export default function Verify() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const [text, setText] = useState(code);
  const { data, loading, error } = useFetch(code ? `/public/verify/${encodeURIComponent(code)}` : null);
  const submit = (event) => {
    event.preventDefault();
    if (text.trim()) navigate(`/verify/${encodeURIComponent(text.trim().toUpperCase())}`);
  };
  return (
    <div className="mx-auto max-w-2xl">
      <PageHead title="Verify a certificate" text="Enter the ID printed on the certificate, or scan its QR code." doodle="scroll" />
      <Card as="form" onSubmit={submit} className="flex flex-wrap gap-2.5">
        <label className="min-w-0 flex-1 basis-56"><span className="sr-only">Certificate ID</span><input className="input uppercase" value={text} onChange={(e) => setText(e.target.value)} placeholder="LAP-2026-XXXXXXXX" required /></label>
        <button type="submit" className="btn btn-main">Verify</button>
      </Card>
      <div className="mt-6" aria-live="polite">
        {code && loading && <Loading text="Checking the finish line photos..." />}
        {code && !loading && error && <Card className="flex items-center gap-4"><Doodle name="cone" size={96} mood="sad" /><div><h2 className="text-2xl">Not verified</h2><p className="text-soft">{error}</p></div></Card>}
        {code && !loading && data && (
          <Card className="pop !border-leaf/60" style={{ boxShadow: '0 20px 60px -20px #12a150' }}>
            <p className="flex items-center gap-2 font-display text-2xl font-bold text-[var(--good)]"><BadgeCheck size={30} aria-hidden="true" />Valid certificate</p>
            <dl className="row-line mt-3">{[['Name', data.name], ['Course', data.course], ['Date', niceDate(data.date)]].map(([name, value]) => <div key={name} className="grid gap-1 py-3 sm:grid-cols-[120px_1fr]"><dt className="text-soft">{name}</dt><dd className="text-lg font-semibold">{value}</dd></div>)}</dl>
          </Card>
        )}
      </div>
    </div>
  );
}
