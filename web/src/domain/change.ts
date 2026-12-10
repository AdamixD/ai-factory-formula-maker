// The day of a change and of a verification (NFR-02, FR-28).

/** Today's date in the browser's time zone, as RRRR-MM-DD (verification dates, the day of a change). */
export function today(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
