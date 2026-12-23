import { booking, dateProblem, closedDaysLabel, policySlots } from "@/lib/booking";
import { clientIp, demoAllowed, json, n8nHeaders, n8nUrl, rateLimited } from "@/lib/booking-server";

// GET /api/availability?date=YYYY-MM-DD → { date, availableSlots: ["12:00", ...] }
// Proxies the n8n "availability" webhook (Google Calendar busy times + Supabase reservations) so its
// URL and secret stay on the server, and visitors only ever see free start times.
export async function GET(request) {
  if (rateLimited(`avail:${clientIp(request)}`, 60, 60_000)) return json({ error: "Too many requests. Wait a minute and try again." }, 429);

  const date = request.nextUrl.searchParams.get("date") || "";
  const problem = dateProblem(date);
  if (problem === "invalid") return json({ error: "Use a date like 2027-01-14." }, 400);
  if (problem === "outside") return json({ error: `Pick a day between tomorrow and ${booking.windowDays} days from now.` }, 400);
  if (problem === "closed") return json({ date, availableSlots: [], reason: "closed", message: `The studio is closed on ${closedDaysLabel()}.` });

  const allowed = policySlots(date);
  const url = n8nUrl("N8N_AVAILABILITY_URL");

  if (!url) {
    if (!demoAllowed()) return json({ error: "Online booking is offline right now. Please call or email the studio." }, 503);
    // Demo: studio rules only, no calendar. The form labels this so nobody mistakes it for real availability.
    return json({ date, availableSlots: allowed, demo: true });
  }

  try {
    const target = new URL(url);
    target.searchParams.set("date", date);
    const res = await fetch(target, { headers: n8nHeaders({ Accept: "application/json" }), cache: "no-store", signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`n8n availability ${res.status}`);
    const data = await res.json();
    const fromCalendar = Array.isArray(data?.availableSlots) ? data.availableSlots : [];
    // Never offer a time outside the studio's own rules, whatever the workflow returns.
    const availableSlots = allowed.filter((t) => fromCalendar.includes(t));
    return json({ date, availableSlots });
  } catch (err) {
    console.error("[availability]", err);
    return json({ error: "Couldn't check the diary just now." }, 502);
  }
}
