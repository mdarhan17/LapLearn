import { Button, Empty } from '../../components/ui.jsx';
import { useTitle } from '../../hooks/useSmall.js';

export default function NotFound() {
  useTitle('Page not found');
  return <Empty heading="h1" doodle="cone" title="This track is closed" text="The page does not exist or was moved."><Button to="/">Go to the start</Button></Empty>;
}
