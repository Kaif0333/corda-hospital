// All clinic times are India Standard Time (UTC+5:30, no daylight saving).
export const IST = 5.5 * 60 * 60 * 1000;
const DAY = 86_400_000;
export const istDayStart = (ms: number) => Math.floor((ms + IST) / DAY) * DAY - IST;
export const istWeekday = (ms: number) => new Date(ms + IST).getUTCDay();
export const addDays = (ms: number, n: number) => ms + n * DAY;
const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", ...o });
const time = f({ hour: "numeric", minute: "2-digit", hour12: true });
const day = f({ weekday: "long", day: "numeric", month: "long" });
const short = f({ weekday: "short", day: "numeric", month: "short" });
export const fmtTime = (ms: number) => time.format(ms).toLowerCase().replace(/\s/g, "\u00a0"); // "9:00 am" never splits over two lines
export const fmtDay = (ms: number) => day.format(ms);
export const fmtShort = (ms: number) => short.format(ms);
export const fmtWhen = (ms: number) => `${fmtShort(ms)}, ${fmtTime(ms)}`;
