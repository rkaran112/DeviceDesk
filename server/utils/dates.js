// Every due date is a calendar day in Indian Standard Time (UTC+05:30).
// IST has no daylight saving, so a fixed offset is always correct.
const IST_OFFSET = '+05:30';
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

// Returns the IST calendar day of a date as "YYYY-MM-DD".
export function toISTDay(date = new Date()) {
  return new Date(date.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

// A device is due at the last moment of its due day in IST.
export function endOfISTDay(day) {
  return new Date(`${day}T23:59:59.999${IST_OFFSET}`);
}

// Accepts only real calendar days, so "2026-02-31" is rejected.
export function isValidDay(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = endOfISTDay(day);
  return !Number.isNaN(date.getTime()) && toISTDay(date) === day;
}
