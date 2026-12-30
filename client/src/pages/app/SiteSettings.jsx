import Form from '../../components/Form.jsx';
import { Card, Load, PageHead } from '../../components/ui.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import api from '../../services/api.js';

export default function SiteSettings() {
  const toast = useToast();
  const state = useFetch('/admin/settings');
  return (
    <>
      <PageHead title="Site settings" text="Contact details of the public website, and registration." doodle="robot" />
      <Card className="max-w-2xl">
        <Load state={state}>
          {(data) => (
            <Form initial={data} submitText="Save settings" onSubmit={async (values) => { await api.put('/admin/settings', values); toast.success('Settings saved.'); }}
              fields={[
                { name: 'supportEmail', label: 'Contact email', type: 'email', required: true, half: true },
                { name: 'supportPhone', label: 'Contact phone', type: 'tel', half: true },
                { name: 'address', label: 'Address' },
                { name: 'registrationOpen', label: 'New students can register', type: 'checkbox', hint: 'Switch this off when the admission is closed.' },
              ]}
            />
          )}
        </Load>
      </Card>
    </>
  );
}
