// The whole app shows dates in Indian Standard Time, the same as the server.
const timeZone = 'Asia/Kolkata';
const DAY_MS = 24 * 60 * 60 * 1000;

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit', month: 'short', year: 'numeric', timeZone,
});
const timeFormat = new Intl.DateTimeFormat('en-IN', {
  hour: 'numeric', minute: '2-digit', timeZone,
});
// The en-CA format is "YYYY-MM-DD", which is what date inputs need.
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  day: '2-digit', month: '2-digit', year: 'numeric', timeZone,
});

export const formatDate = (value) => dateFormat.format(new Date(value));
export const formatDateTime = (value) =>
  `${formatDate(value)}, ${timeFormat.format(new Date(value))}`;

export const todayInIST = () => dayFormat.format(new Date());

// Describes a due date in words: "Due tomorrow", "3 days overdue".
export function describeDueDate(dueDate) {
  const dueDay = dayFormat.format(new Date(dueDate));
  const days = Math.round((Date.parse(dueDay) - Date.parse(todayInIST())) / DAY_MS);

  if (days < -1) return `${-days} days overdue`;
  if (days === -1) return '1 day overdue';
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  return `Due in ${days} days`;
}
