const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's date in the Philippines, as YYYY-MM-DD. */
export function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
}

export function isDate(value: string) {
  if (!DAY.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** A real date that is not in the future. */
export function isDiaryDate(value: string) {
  return isDate(value) && value >= "2000-01-01" && value <= today();
}

export function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function formatDate(value: string, options: Intl.DateTimeFormatOptions = { dateStyle: "full" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(
    new Date(`${value}T00:00:00Z`),
  );
}

/** The Philippine date of a moment, such as when a capsule opens: "June 15, 2027". */
export function formatMoment(moment: string) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "Asia/Manila" }).format(new Date(moment));
}

/** Months are written as YYYY-MM. */
export function isMonth(value: string) {
  return isDate(`${value}-01`);
}

export function addMonths(month: string, months: number) {
  const date = new Date(`${month}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date.toISOString().slice(0, 7);
}

/** Every day of the month, plus how many empty boxes come before day 1 (Sunday first). */
export function monthGrid(month: string) {
  const days: string[] = [];
  for (let day = `${month}-01`; day.startsWith(month); day = addDays(day, 1)) days.push(day);
  return { days, blanks: new Date(`${month}-01T00:00:00Z`).getUTCDay() };
}
