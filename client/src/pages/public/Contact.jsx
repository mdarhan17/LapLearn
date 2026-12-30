import { useState } from 'react';
import Form from '../../components/Form.jsx';
import { Button, Card, Empty, PageHead } from '../../components/ui.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';

const FIELDS = [
  { name: 'name', label: 'Your name', required: true, half: true, autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', required: true, half: true, autoComplete: 'email' },
  { name: 'subject', label: 'Subject', required: true },
  { name: 'message', label: 'Message', type: 'textarea', rows: 6, required: true, hint: 'At least 10 characters' },
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const { data: site } = useFetch('/public/site');
  const send = async (values) => {
    await api.post('/public/contact', values);
    setSent(true);
  };
  return (
    <>
      <PageHead title="Contact" text="Questions about a course, a batch or an internship? Write to us." doodle="chat" />
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card>{sent ? <Empty doodle="rocket" title="Message sent" text="We read every message and answer by email."><Button kind="soft" onClick={() => setSent(false)}>Write another message</Button></Empty> : <Form fields={FIELDS} onSubmit={send} submitText="Send message" />}</Card>
        <Card className="grid content-start gap-3 self-start">
          <h2 className="text-2xl">Reach us directly</h2>
          {site?.supportEmail && <a className="link w-fit break-all" href={`mailto:${site.supportEmail}`}>{site.supportEmail}</a>}
          {site?.supportPhone && <a className="link w-fit" href={`tel:${site.supportPhone}`}>{site.supportPhone}</a>}
          {site?.address && <p>{site.address}</p>}
        </Card>
      </div>
    </>
  );
}
