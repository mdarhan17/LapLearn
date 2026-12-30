import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import Doodle from '../../components/Doodle.jsx';
import Form from '../../components/Form.jsx';
import { Alert, Card } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import useFetch from '../../hooks/useFetch.js';
import { useTitle } from '../../hooks/useSmall.js';

const EMAIL = { name: 'email', label: 'Email', type: 'email', required: true, autoComplete: 'email' };

// Shared frame. Lappy covers its eyes while a password is typed.
function AuthPage({ title, text, fields, onSubmit, submitText, note, children }) {
  useTitle(title);
  const { user } = useAuth();
  const { state } = useLocation();
  const [field, setField] = useState('');
  if (user) return <Navigate to={state?.from || '/app'} replace />;
  return (
    <div className="mx-auto max-w-md">
      <div className="relative z-10 -mb-3 flex justify-center"><Doodle name="lappy" size={170} hideEyes={field.toLowerCase().includes('password')} mood={field ? 'wow' : 'happy'} /></div>
      <Card className="!p-7">
        <h1 className="text-3xl font-extrabold">{title}</h1>
        <p className="mb-5 mt-1 text-soft">{text}</p>
        {note && <div className="mb-4"><Alert tone="warn">{note}</Alert></div>}
        <Form fields={fields} onSubmit={onSubmit} submitText={submitText} onFocusField={setField} />
        <p className="mt-5 text-center">{children}</p>
      </Card>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  return (
    <AuthPage title="Welcome back" text="Your next lap is waiting." onSubmit={login} submitText="Log in" fields={[EMAIL, { name: 'password', label: 'Password', type: 'password', required: true, autoComplete: 'current-password' }]}>
      New here? <Link className="link" to="/register" state={state}>Create an account</Link>
    </AuthPage>
  );
}

export function Register() {
  const { register } = useAuth();
  const { state } = useLocation();
  const { data: site } = useFetch('/public/site');
  const closed = site && !site.registrationOpen && !site.isEmpty;
  return (
    <AuthPage
      title="Create your account"
      text="It takes less than a minute."
      onSubmit={register}
      submitText="Create account"
      note={site?.isEmpty ? 'This is the first account, so it becomes the admin.' : closed ? 'Registration is closed at the moment.' : ''}
      fields={[
        { name: 'name', label: 'Full name', required: true, autoComplete: 'name', hint: 'This name is printed on your certificates.' },
        EMAIL,
        { name: 'college', label: 'College' },
        { name: 'password', label: 'Password', type: 'password', required: true, autoComplete: 'new-password', hint: 'At least 8 characters, with a letter and a number' },
      ]}
    >
      Already have an account? <Link className="link" to="/login" state={state}>Log in</Link>
    </AuthPage>
  );
}
