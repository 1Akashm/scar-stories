import { booking, dateProblem, closedDaysLabel, policySlots, zonedToUtc } from "@/lib/booking";
import { clientIp, demoAllowed, fetchBookedPeriods, json, n8nHeaders, n8nUrl, rateLimited, supabaseConfig } from "@/lib/booking-server";

// GET /api/availability?date=YYYY-MM-DD
//   → { date, slots: [{ time: "13:00", available: false }, ...], availableSlots: ["12:00", ...] }
// Every slot the studio rules allow is listed; ones already booked in Supabase (pending or confirmed)
// come back with available: false so the form can show them greyed out and unclickable.
// If the n8n availability webhook is configured, Google Calendar busy times are applied too.
export async function GET(request) {
  if (rateLimited(`avail:${clientIp(request)}`, 60, 60_000)) return json({ error: "Too many requests. Wait a minute and try again." }, 429);

  const date = request.nextUrl.searchParams.get("date") || "";
  const problem = dateProblem(date);
  if (problem === "invalid") return json({ error: "Use a date like 2027-01-14." }, 400);
  if (problem === "outside") return json({ error: `Pick a day between tomorrow and ${booking.windowDays} days from now.` }, 400);
  if (problem === "closed") return json({ date, slots: [], availableSlots: [], reason: "closed", message: `The studio is closed on ${closedDaysLabel()}.` });

  const allowed = policySlots(date);
  const supabase = supabaseConfig();
  const calendarUrl = n8nUrl("N8N_AVAILABILITY_URL");

  if (!supabase && !calendarUrl) {
    if (!demoAllowed()) return json({ error: "Online booking is offline right now. Please call or email the studio." }, 503);
    // Demo: studio rules only. The form labels this so nobody mistakes it for real availability.
    return json({ date, slots: allowed.map((time) => ({ time, available: true })), availableSlots: allowed, demo: true });
  }

  try {
    const dayStart = zonedToUtc(date, "00:00");
    const dayEnd = new Date(dayStart.getTime() + 86400e3);
    const [booked, calendarFree] = await Promise.all([
      supabase ? fetchBookedPeriods(supabase, dayStart, dayEnd) : [],
      calendarUrl ? fetchCalendarFree(calendarUrl, date) : null,
    ]);

    const slots = allowed.map((time) => {
      const start = zonedToUtc(date, time).getTime();
      const end = start + booking.consultMinutes * 60e3;
      const taken = booked.some((p) => start < p.end && end > p.start);
      const calendarBusy = calendarFree ? !calendarFree.includes(time) : false;
      return { time, available: !taken && !calendarBusy };
    });
    return json({ date, slots, availableSlots: slots.filter((s) => s.available).map((s) => s.time) });
  } catch (err) {
    console.error("[availability]", err);
    return json({ error: "Couldn't check the diary just now." }, 502);
  }
}

async function fetchCalendarFree(url, date) {
  const target = new URL(url);
  target.searchParams.set("date", date);
  const res = await fetch(target, { headers: n8nHeaders({ Accept: "application/json" }), cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`n8n availability ${res.status}`);
  const data = await res.json();
  return Array.isArray(data?.availableSlots) ? data.availableSlots : [];
}
