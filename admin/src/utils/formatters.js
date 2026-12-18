const TIME_ZONE = 'Asia/Jakarta';
const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE, day: 'numeric', month: 'short', year: 'numeric',
});
const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE, day: 'numeric', month: 'short',
});
const timeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
const dayFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
const keyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
});
const numberFormatter = new Intl.NumberFormat('id-ID');

export function formatNumber(value) {
  return numberFormatter.format(value);
}

export function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : '—';
}

export function formatTime(value) {
  return value ? `${timeFormatter.format(new Date(value))} WIB` : '—';
}

export function formatDateTime(value) {
  return value ? `${formatDate(value)}, ${formatTime(value)}` : '—';
}

export function formatChartDate(dateKey) {
  return shortDateFormatter.format(new Date(`${dateKey}T00:00:00+07:00`));
}

export function formatToday() {
  return dayFormatter.format(new Date());
}

export function todayKey() {
  const parts = Object.fromEntries(keyFormatter.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function programLabel(program) {
  return program || 'Tanpa program studi';
}
