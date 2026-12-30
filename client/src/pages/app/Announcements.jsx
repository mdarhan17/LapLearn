import { PageHead } from '../../components/ui.jsx';
import AnnouncementList from '../course/AnnouncementList.jsx';

export default function Announcements() {
  return (
    <>
      <PageHead title="Announcements" text="News from the admin and your trainers." doodle="horn" />
      <AnnouncementList />
    </>
  );
}
