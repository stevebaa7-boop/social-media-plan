// Date helpers — always local time, never toISOString().
// A YYYY-MM-DD string is a calendar date, not an instant in UTC.

export const WEEKDAY_NAMES_EN = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

export const WEEKDAY_SHORT_FR = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

export const WEEKDAY_NAMES_FR = [
  'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi',
];

export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseDate(date: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayISO(): string {
  return formatDate(new Date());
}

export function addDays(date: string, amount: number): string {
  const next = parseDate(date);
  next.setDate(next.getDate() + amount);
  return formatDate(next);
}

export function getWeekday(date: string): number {
  return parseDate(date).getDay();
}

export function daysInMonth(month: string): number {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(year, monthIndex, 0).getDate();
}

export function monthDates(month: string): string[] {
  const count = daysInMonth(month);
  return Array.from({ length: count }, (_, index) => `${month}-${pad2(index + 1)}`);
}

export function monthStart(month: string): string {
  return `${month}-01`;
}

export function monthEnd(month: string): string {
  return `${month}-${pad2(daysInMonth(month))}`;
}

export function shiftMonth(month: string, amount: number): string {
  const [year, monthIndex] = month.split('-').map(Number);
  const date = new Date(year, monthIndex - 1 + amount, 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function previousMonth(month: string): string {
  return shiftMonth(month, -1);
}

export function isDateInWeek(date: string, weekStart: string): boolean {
  return date >= weekStart && date <= addDays(weekStart, 6);
}

export function formatMonthFr(month: string): string {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(year, monthIndex - 1, 1).toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });
}
