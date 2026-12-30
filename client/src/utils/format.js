export const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value || 0);
export const fee = (value) => (value ? money(value) : 'Free');
export const niceDate = (date) => (date ? new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const niceTime = (date) => new Date(date).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const niceDateTime = (date) => `${new Date(date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}, ${niceTime(date)}`;

export function timeAgo(date) {
  const minutes = Math.round((Date.now() - new Date(date)) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  if (minutes < 7 * 24 * 60) return `${Math.round(minutes / 1440)} d ago`;
  return niceDate(date);
}

export function timeLeft(date) {
  const minutes = Math.round((new Date(date) - Date.now()) / 60000);
  if (minutes <= 0) return 'overdue';
  if (minutes < 60) return `${minutes} min left`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h left`;
  return `${Math.round(minutes / 1440)} days left`;
}

export const fileSize = (bytes = 0) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
export const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;

// Values for <input type="date"> and <input type="datetime-local"> in local time
const two = (n) => String(n).padStart(2, '0');
export const toDateInput = (value) => {
  const d = new Date(value);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};
export const toDateTimeInput = (value) => `${toDateInput(value)}T${two(new Date(value).getHours())}:${two(new Date(value).getMinutes())}`;
