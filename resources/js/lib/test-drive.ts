/**
 * Local calendar date `days` from today as `YYYY-MM-DD` (what `<input type="date">` expects).
 */
export function addDaysIso(days: number, from: Date = new Date()): string {
    const d = new Date(
        from.getFullYear(),
        from.getMonth(),
        from.getDate() + days,
    );
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');

    return `${d.getFullYear()}-${mm}-${dd}`;
}
