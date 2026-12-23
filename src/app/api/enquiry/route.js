import { booking, policySlots, slotInstants, validateEnquiry, validateFile } from "@/lib/booking";
import { clientIp, demoAllowed, fetchBookedPeriods, json, n8nHeaders, n8nUrl, rateLimited, sameOrigin, supabaseConfig } from "@/lib/booking-server";

const FIELDS = ["name", "email", "phone", "style", "placement", "date", "time", "description"];
const UUID_RE = /^[0-9a-f-]{16,64}$/i;

// POST /api/enquiry (multipart form) → 201 { reference } | 400 { errors } | 409 slot taken
// Validates everything again server-side, then hands the enquiry to the n8n "submit enquiry" webhook,
// which rechecks the calendar, reserves the slot atomically, creates the calendar hold, PDF and emails.
export async function POST(request) {
  if (!sameOrigin(request)) return json({ error: "Forbidden." }, 403);
  if (rateLimited(`enquiry:${clientIp(request)}`, 5, 10 * 60_000)) return json({ error: "Too many enquiries from this connection. Try again in a few minutes." }, 429);

  let form;
  try {
    form = await request.formData();
  } catch {
    return json({ error: "Couldn't read the form." }, 400);
  }

  // Honeypot: real visitors never see or fill this field. Bots get a quiet fake success.
  if (String(form.get("company") || "").trim()) return json({ ok: true, reference: "SS-RECEIVED" }, 201);

  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) || "").trim()]));
  values.adult = form.get("adult") === "true";
  const errors = validateEnquiry(values);

  const file = form.get("reference");
  const upload = booking.referenceUpload && file && typeof file === "object" && file.size > 0 ? file : null;
  const fileError = validateFile(upload);
  if (fileError) errors.file = fileError;

  if (!errors.date && !errors.time && !policySlots(values.date).includes(values.time)) {
    errors.time = "That time isn't bookable any more. Please pick another.";
  }
  if (Object.keys(errors).length) return json({ error: "Please check the highlighted fields.", errors }, 400);

  const requestId = String(form.get("requestId") || "");
  const { startsAt, endsAt } = slotInstants(values.date, values.time);

  // Quick re-check against Supabase so a page left open can't submit a slot booked since it loaded.
  // The database's no-overlap constraint is still the real guarantee when the booking is saved.
  const supabase = supabaseConfig();
  if (supabase) {
    try {
      const taken = await fetchBookedPeriods(supabase, new Date(startsAt), new Date(endsAt));
      if (taken.length) return json({ error: "Someone just booked that time. Please pick another.", errors: { time: "Someone just booked that time. Please pick another." } }, 409);
    } catch (err) {
      console.error("[enquiry] booked-slot check", err);
      return json({ error: "We couldn't check that time just now. Nothing was booked. Please try again." }, 502);
    }
  }

  const url = n8nUrl("N8N_ENQUIRY_URL");

  if (!url) {
    if (!demoAllowed()) return json({ error: "Online booking is offline right now. Please call or email the studio." }, 503);
    return json({ ok: true, demo: true, reference: `DEMO-${Date.now().toString(36).toUpperCase()}`, startsAt }, 201);
  }

  const out = new FormData();
  for (const k of FIELDS) out.set(k === "description" ? "tattoo_idea" : k, values[k]);
  out.set("starts_at", startsAt);
  out.set("ends_at", endsAt);
  out.set("timezone", booking.timeZone);
  out.set("adult_confirmed", "true");
  if (UUID_RE.test(requestId)) out.set("request_id", requestId);
  if (upload) out.set("reference", upload, upload.name || "reference");

  try {
    const res = await fetch(url, { method: "POST", body: out, headers: n8nHeaders(), cache: "no-store", signal: AbortSignal.timeout(25_000) });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409) return json({ error: "Someone just booked that time. Please pick another.", errors: { time: "Someone just booked that time. Please pick another." } }, 409);
    if (res.status === 400) return json({ error: data?.error || "Please check the highlighted fields.", errors: data?.errors || {} }, 400);
    if (!res.ok) throw new Error(`n8n enquiry ${res.status}`);
    return json({ ok: true, reference: data?.reference || null, startsAt }, 201);
  } catch (err) {
    console.error("[enquiry]", err);
    return json({ error: "We couldn't send your enquiry. Nothing was booked. Please try again, or call the studio." }, 502);
  }
}
