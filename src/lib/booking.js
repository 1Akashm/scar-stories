// Booking rules and helpers shared by the enquiry form (client) and the /api routes (server).
// The n8n guide's numbers (10:00–18:00, 60-minute consults) are examples; these match the studio's
// published hours in content.js and the "Free · 30 min" consultation. Change them here only.

export const booking = {
  timeZone: "Asia/Kathmandu", // Nepal Time (UTC+05:45); all slots are shown and stored against this
  // opening hours per weekday, 0 = Sunday. Missing day = closed (Sun–Mon are drawing days).
  hours: { 2: ["12:00", "20:00"], 3: ["12:00", "20:00"], 4: ["12:00", "20:00"], 5: ["12:00", "20:00"], 6: ["12:00", "20:00"] },
  consultMinutes: 30,
  stepMinutes: 60, // a consult can start on the hour
  leadHours: 24, // no consults sooner than this
  windowDays: 90, // how far ahead people can book
  referenceUpload: false, // reference-photo field: off for now, flip to true once storage is set up
};

export const MAX_MB = 10;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const toHHMM = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** "YYYY-MM-DD" for a timestamp, as seen in the studio's timezone. */
export function dateInZone(ts, tz = booking.timeZone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ts));
}

export function addDays(date, n) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** true only for a real calendar date in YYYY-MM-DD form (rejects 2026-02-31). */
export function isRealDate(date) {
  if (typeof date !== "string" || !DATE_RE.test(date)) return false;
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const weekday = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

function zoneOffsetMs(ts, tz) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ts));
  const g = (t) => Number(p.find((x) => x.type === t).value);
  return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second")) - ts;
}

/** Studio-local date + "HH:MM" → the real instant (handles GMT/BST changes). */
export function zonedToUtc(date, time, tz = booking.timeZone) {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, Number(time.slice(0, 2)), Number(time.slice(3, 5)));
  let ts = guess - zoneOffsetMs(guess, tz);
  const second = zoneOffsetMs(ts, tz);
  if (guess - second !== ts) ts = guess - second;
  return new Date(ts);
}

/** First and last dates someone may pick, in the studio's timezone. */
export function bookingRange(now = Date.now()) {
  const min = dateInZone(now + booking.leadHours * 3600e3);
  return { min, max: addDays(dateInZone(now), booking.windowDays) };
}

/**
 * Why a date can't be booked, or null if it can.
 * "invalid" | "outside" (past / beyond the window) | "closed"
 */
export function dateProblem(date, now = Date.now()) {
  if (!isRealDate(date)) return "invalid";
  const { min, max } = bookingRange(now);
  if (date < min || date > max) return "outside";
  if (!booking.hours[weekday(date)]) return "closed";
  return null;
}

/** Every consult start the rules allow on a date, ignoring the calendar (past + lead time removed). */
export function policySlots(date, now = Date.now()) {
  if (dateProblem(date, now)) return [];
  const [open, close] = booking.hours[weekday(date)].map(toMin);
  const earliest = now + booking.leadHours * 3600e3;
  const out = [];
  for (let s = open; s + booking.consultMinutes <= close; s += booking.stepMinutes) {
    const t = toHHMM(s);
    if (zonedToUtc(date, t).getTime() >= earliest) out.push(t);
  }
  return out;
}

/** Start/end instants for a chosen slot, as ISO strings for the database and calendar. */
export function slotInstants(date, time) {
  const start = zonedToUtc(date, time);
  return { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + booking.consultMinutes * 60e3).toISOString() };
}

export const isTime = (t) => typeof t === "string" && TIME_RE.test(t);

/** 12-hour clock label for a "HH:MM" slot, e.g. "13:00" → "1:00 PM", "12:00" → "12:00 PM". */
export function formatTime(t) {
  if (!isTime(t)) return "";
  const h = Number(t.slice(0, 2));
  return `${((h + 11) % 12) + 1}:${t.slice(3, 5)} ${h < 12 ? "AM" : "PM"}`;
}

/** Human label, e.g. "Thu 7 Jan 2027". */
export function formatDate(date) {
  if (!isRealDate(date)) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T00:00:00Z`));
}

export const closedDaysLabel = () => {
  const names = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
  return names.filter((_, i) => !booking.hours[i]).join(" and ");
};

/** Field checks used by the form and again by the server. Returns { field: message }. */
export function validateEnquiry(v) {
  const s = (k) => (typeof v[k] === "string" ? v[k].trim() : "");
  const e = {};
  if (s("name").length < 2) e.name = "Tell us what to call you.";
  else if (s("name").length > 100) e.name = "Please keep your name under 100 characters.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s("email")) || s("email").length > 200) e.email = "That email doesn't look right. Check for a typo?";
  const digits = s("phone").replace(/\D/g, "");
  if (!/^\+?[\d\s().-]+$/.test(s("phone")) || digits.length < 7 || digits.length > 15) e.phone = "Add a phone number we can reach you on, e.g. +977 98XXXXXXXX.";
  if (!s("style")) e.style = "Pick the closest style, or Custom if you're not sure.";
  if (!s("placement")) e.placement = "Where on the body? 'Not sure yet' is a fine answer.";
  const dp = s("date") ? dateProblem(s("date")) : "missing";
  if (dp === "missing" || dp === "invalid") e.date = "Pick a day for your consultation.";
  else if (dp === "outside") e.date = `Choose a day between tomorrow and ${booking.windowDays} days from now.`;
  else if (dp === "closed") e.date = `The studio is closed on ${closedDaysLabel()}. Try another day.`;
  if (!e.date && !isTime(s("time"))) e.time = "Pick one of the free times.";
  if (s("description").length < 20) e.description = `A little more, please: at least 20 characters (${s("description").length}/20).`;
  else if (s("description").length > 3000) e.description = "Please keep it under 3,000 characters; you can tell Sameer the rest at the consult.";
  if (v.adult !== true && v.adult !== "true") e.adult = "We only tattoo clients aged 18 and over.";
  return e;
}

export function validateFile(file) {
  if (!file) return null;
  if (!file.type?.startsWith("image/")) return "Reference must be an image (JPG, PNG, WebP, HEIC).";
  if (file.size > MAX_MB * 1024 * 1024) return `That image is over ${MAX_MB} MB. Try a smaller one.`;
  return null;
}
