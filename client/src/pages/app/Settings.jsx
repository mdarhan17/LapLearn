import { useRef, useState } from 'react';
import Form from '../../components/Form.jsx';
import { Avatar, Button, Card, Chips, FileLink, PageHead } from '../../components/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import api, { saveToken } from '../../services/api.js';

const TYPES = [['material', 'New study material'], ['session', 'Live classes and reminders'], ['assignment', 'Assignments, quizzes and deadlines'], ['marks', 'Marks and feedback'], ['message', 'Messages and answers'], ['application', 'Internship applications'], ['certificate', 'Certificates'], ['announcement', 'Announcements'], ['enrollment', 'Enrollments'], ['payment', 'Payments']];

const PROFILE = {
  student: [
    { name: 'name', label: 'Full name', required: true, half: true }, { name: 'phone', label: 'Phone', type: 'tel', half: true },
    { name: 'college', label: 'College', half: true }, { name: 'department', label: 'Department', half: true },
    { name: 'year', label: 'Year', half: true }, { name: 'usn', label: 'USN or register number', half: true },
    { name: 'skills', label: 'Skills', hint: 'Separate with commas' },
    { name: 'linkedin', label: 'LinkedIn link', type: 'url', half: true }, { name: 'github', label: 'GitHub link', type: 'url', half: true },
  ],
  trainer: [
    { name: 'name', label: 'Full name', required: true, half: true }, { name: 'phone', label: 'Phone', type: 'tel', half: true },
    { name: 'expertise', label: 'Expertise', hint: 'Shown on the public trainers page' }, { name: 'bio', label: 'About you', type: 'textarea' },
    { name: 'linkedin', label: 'LinkedIn link', type: 'url', half: true }, { name: 'github', label: 'GitHub link', type: 'url', half: true },
  ],
  admin: [{ name: 'name', label: 'Full name', required: true, half: true }, { name: 'phone', label: 'Phone', type: 'tel', half: true }],
};

// Button that opens the file window and uploads at once
function UploadButton({ url, accept, text, onDone }) {
  const input = useRef(null);
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const upload = async (event) => {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const { data } = await api.post(url, form);
      toast.success(data.message);
      onDone();
    } catch (error) {
      toast.error(error.message);
    }
    setBusy(false);
  };
  return <><input ref={input} type="file" accept={accept} className="hidden" onChange={upload} /><Button kind="soft" size="sm" busy={busy} onClick={() => input.current.click()}>{text}</Button></>;
}

export default function Settings() {
  const { user, refresh } = useAuth();
  const { dark, setDark, buddy, setBuddy } = useTheme();
  const toast = useToast();

  const save = async (values, message = 'Saved.') => {
    await api.put('/profile', values);
    await refresh();
    toast.success(message);
  };
  const toggleType = (type) => {
    const muted = user.mutedNotifications || [];
    save({ mutedNotifications: muted.includes(type) ? muted.filter((t) => t !== type) : [...muted, type] }).catch((e) => toast.error(e.message));
  };
  const changePassword = async ({ again, ...values }, { reset }) => {
    if (again !== values.newPassword) throw new Error('The two new passwords are not the same.');
    const { data } = await api.put('/auth/password', values);
    saveToken(data.token);
    reset();
    toast.success('Password changed. Other devices are logged out.');
  };

  return (
    <>
      <PageHead title="Profile and settings" text="Your name is printed on certificates exactly as written here." doodle="paint" />
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-5">
          <Card>
            <div className="mb-5 flex flex-wrap items-center gap-4"><Avatar user={user} size={84} /><div><strong className="block text-xl">{user.name}</strong><span className="block text-soft">{user.email}</span><div className="mt-2"><UploadButton url="/profile/photo" accept=".png,.jpg,.jpeg,.webp" text="Change photo" onDone={refresh} /></div></div></div>
            <Form fields={PROFILE[user.role]} initial={user} onSubmit={(values) => save(values, 'Profile saved.')} submitText="Save profile" />
          </Card>
          {user.role === 'student' && <Card><h2 className="mb-1 text-xl">Resume</h2><p className="mb-3 text-soft">Used when you apply for internships. PDF or Word, up to 5 MB.</p><div className="flex flex-wrap items-center gap-2"><FileLink file={user.resume} /><UploadButton url="/profile/resume" accept=".pdf,.doc,.docx" text={user.resume ? 'Replace resume' : 'Upload resume'} onDone={refresh} /></div></Card>}
          <Card><h2 className="mb-3 text-xl">Change password</h2><Form onSubmit={changePassword} submitText="Change password" fields={[{ name: 'currentPassword', label: 'Current password', type: 'password', required: true, autoComplete: 'current-password' }, { name: 'newPassword', label: 'New password', type: 'password', required: true, autoComplete: 'new-password', hint: 'At least 8 characters, with a letter and a number' }, { name: 'again', label: 'New password again', type: 'password', required: true, autoComplete: 'new-password' }]} /></Card>
        </div>
        <div className="grid content-start gap-5">
          <Card className="grid gap-4">
            <h2 className="text-xl">Look</h2>
            <Chips label="Colour mode" value={dark ? 'dark' : 'light'} onChange={(v) => setDark(v === 'dark')} options={[['light', 'Light'], ['dark', 'Dark']]} />
            <label className="flex cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[#8a2be2]" checked={buddy} onChange={(e) => setBuddy(e.target.checked)} /><span className="font-semibold">Show Lappy in the corner</span></label>
            {user.role === 'student' && <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-[#8a2be2]" checked={user.showOnLeaderboard !== false} onChange={(e) => save({ showOnLeaderboard: e.target.checked }).catch((x) => toast.error(x.message))} /><span><span className="font-semibold">Show me in the league table</span><span className="block text-sm text-soft">Others see your name, photo and points.</span></span></label>}
          </Card>
          <Card><h2 className="mb-2 text-xl">Notifications</h2><div className="grid gap-1">{TYPES.map(([type, text]) => <label key={type} className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-1.5 hover:bg-violet/10"><input type="checkbox" className="h-5 w-5 accent-[#8a2be2]" checked={!user.mutedNotifications?.includes(type)} onChange={() => toggleType(type)} />{text}</label>)}</div></Card>
        </div>
      </div>
    </>
  );
}
