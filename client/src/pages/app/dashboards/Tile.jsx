import { Link } from 'react-router-dom';
import Doodle from '../../../components/Doodle.jsx';

// Number tile with a doodle. The whole tile is a link.
export default function Tile({ value, label, to, doodle, color, note }) {
  return (
    <Link to={to} className="glass glow flex items-center gap-2 overflow-hidden py-3 pl-4 pr-2" style={{ '--glow': color }}>
      <span className="min-w-0 flex-1">
        <strong className="block truncate font-display text-3xl font-extrabold leading-tight">{value}</strong>
        <span className="block text-sm font-semibold">{label}</span>
        {note && <span className="block text-sm text-soft">{note}</span>}
      </span>
      <Doodle name={doodle} size={64} quiet />
    </Link>
  );
}
