export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

export function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid Date';
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

export function formatEventTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

export function formatDateTimeFull(isoString: string): string {
  return `${formatEventDate(isoString)} · ${formatEventTime(isoString)}`;
}

export function getMonthDayBadge(isoString: string): { month: string; day: string } {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return { month: 'TBD', day: '--' };
  return {
    month: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(date).toUpperCase(),
    day: String(date.getDate()).padStart(2, '0')
  };
}

export function formatRelativeCountdown(isoString: string): string {
  const target = new Date(isoString).getTime();
  const diffMs = target - Date.now();
  if (diffMs <= 0) return 'Started';
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return hours <= 1 ? 'In <1 hr' : `In ${hours} hrs`;
  const days = Math.ceil(diffMs / 86_400_000);
  return days === 1 ? 'Tomorrow' : `In ${days} days`;
}

export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export interface CategoryTheme {
  label: string;
  gradient: string;
  badgeClass: string;
}

export function getCategoryTheme(category: string): CategoryTheme {
  switch (category.toLowerCase()) {
    case 'concert':
      return {
        label: 'Concert',
        gradient: 'from-indigo-600 via-violet-600 to-fuchsia-600',
        badgeClass: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30'
      };
    case 'conference':
      return {
        label: 'Conference',
        gradient: 'from-cyan-600 via-sky-600 to-blue-700',
        badgeClass: 'bg-sky-500/15 text-sky-400 border-sky-500/30'
      };
    case 'sports':
      return {
        label: 'Sports',
        gradient: 'from-emerald-600 via-teal-600 to-cyan-700',
        badgeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      };
    case 'theatre':
      return {
        label: 'Theatre',
        gradient: 'from-amber-600 via-orange-600 to-rose-600',
        badgeClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30'
      };
    default:
      return {
        label: category.charAt(0).toUpperCase() + category.slice(1),
        gradient: 'from-slate-600 via-indigo-700 to-slate-800',
        badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30'
      };
  }
}
