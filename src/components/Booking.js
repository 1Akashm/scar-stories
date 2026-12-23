"use client";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { finale, placements, studio, styles } from "@/data/content";
import { InkSplat } from "./Ink";
import { MAX_MB, booking, bookingRange, formatDate, formatTime, validateEnquiry, validateFile } from "@/lib/booking";

const empty = { name: "", email: "", phone: "", style: "", placement: "", date: "", time: "", description: "", adult: false };
const ALL_TOUCHED = Object.fromEntries([...Object.keys(empty), "file"].map((k) => [k, true]));
const noSlots = { state: "idle", slots: [], message: "", demo: false };
const newRequestId = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2, 14)}`);

function validate(v, file) {
  const e = validateEnquiry(v);
  const fe = validateFile(file);
  if (fe) e.file = fe;
  return e;
}

/** FINAL CHAPTER — MAKE IT PERMANENT */
export default function Booking() {
  const root = useRef(null);
  const formRef = useRef(null);
  const uid = useId();
  const [values, setValues] = useState(empty);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const [slots, setSlots] = useState(noSlots);
  const [slotsTick, setSlotsTick] = useState(0); // bump to refetch the same date
  const [range, setRange] = useState(null); // min/max dates, set after mount (avoids a hydration mismatch)
  const [submitError, setSubmitError] = useState("");
  const [result, setResult] = useState(null); // { reference, demo }
  const [honey, setHoney] = useState("");
  const requestId = useRef(null);

  useEffect(() => {
    setRange(bookingRange());
    requestId.current = newRequestId();
  }, []);

  // When a day is picked, ask the server which consult times are actually free.
  useEffect(() => {
    if (!values.date || validateEnquiry({ ...values, time: "00:00" }).date) {
      setSlots(noSlots);
      return;
    }
    const ctrl = new AbortController();
    setSlots({ ...noSlots, state: "loading" });
    fetch(`/api/availability?date=${encodeURIComponent(values.date)}`, { signal: ctrl.signal, cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Couldn't load times.");
        const list = Array.isArray(data.slots) ? data.slots : (data.availableSlots || []).map((time) => ({ time, available: true }));
        setSlots({ state: "ready", slots: list, message: data.message || "", demo: !!data.demo });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setSlots({ ...noSlots, state: "error", message: e.message });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.date, slotsTick]);

  // A previously chosen time that's no longer free is cleared rather than silently submitted.
  useEffect(() => {
    if (slots.state === "ready" && values.time && !slots.slots.some((s) => s.time === values.time && s.available)) setValues((v) => ({ ...v, time: "" }));
  }, [slots, values.time]);

  const freeCount = slots.slots.filter((s) => s.available).length;
  const pickTime = (time) => {
    const next = { ...values, time };
    setValues(next);
    setSubmitError("");
    setTouched((t) => ({ ...t, time: true }));
    setErrors(validate(next, file));
  };
  // "Book this style" links in Chapter 03 preselect the style here
  useEffect(() => {
    const onPick = (e) => {
      setValues((v) => ({ ...v, style: e.detail }));
      setErrors((er) => ({ ...er, style: undefined }));
    };
    window.addEventListener("pick-style", onPick);
    return () => window.removeEventListener("pick-style", onPick);
  }, []);

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.set(q("[data-reveal]"), { visibility: "visible" });
        const split = SplitText.create(q("[data-headline]"), { type: "chars,words", mask: "chars" });

        // the final image opens like an aperture while the headline spreads across it
        const fin = q("[data-finale]")[0];
        gsap
          .timeline({ scrollTrigger: { trigger: fin, start: "top 75%", end: "bottom 60%", scrub: 0.6 } })
          .fromTo(q("[data-aperture]"), { clipPath: "inset(18% 42% 18% 42%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.inOut" }, 0)
          .fromTo(q("[data-aperture] img"), { scale: 1.5 }, { scale: 1, ease: "power2.out" }, 0)
          .fromTo(split.chars, { yPercent: 110 }, { yPercent: 0, stagger: 0.02, ease: "expo.out", duration: 0.4 }, 0.15)
          .fromTo(q("[data-stroke]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "power2.inOut", duration: 0.4 }, 0.55);

        // Each column reveals when it reaches the screen itself. On phones the text sits above the
        // form, so it must not wait for the form's trigger (it used to stay blank until then).
        gsap
          .timeline({ scrollTrigger: { trigger: q("[data-side]")[0], start: "top 85%", toggleActions: "play play none none" } })
          .from(q("[data-splash]"), { scale: 0, duration: 0.7, stagger: 0.1, ease: "back.out(2.5)" })
          .from(q("[data-side] > *"), { x: -30, autoAlpha: 0, stagger: 0.08, duration: 0.7 }, 0.1);
        gsap.from(q("[data-form]"), { y: 80, rotate: 2, autoAlpha: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: q("[data-form]")[0], start: "top 90%", toggleActions: "play play none none" } });
        // ink spreads up from the bottom as the chapter arrives
        gsap.fromTo(root.current, { clipPath: "circle(30% at 50% 100%)" }, { clipPath: "circle(150% at 50% 100%)", ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 25%", scrub: true } });
        return () => split.revert();
      });
    },
    { scope: root }
  );

  const set = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    const next = { ...values, [k]: val, ...(k === "date" ? { time: "" } : {}) };
    setValues(next);
    setSubmitError("");
    if (touched[k] || (k === "date" && val)) setErrors(validate(next, file));
    if (k === "date") setTouched((t) => ({ ...t, date: true }));
  };
  const blur = (k) => () => {
    setTouched((t) => ({ ...t, [k]: true }));
    setErrors(validate(values, file));
  };
  const onFile = (e) => {
    const f = e.target.files?.[0] || null;
    setFile(f);
    setTouched((t) => ({ ...t, file: true }));
    setErrors(validate(values, f));
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(values, file);
    setErrors(errs);
    setTouched(ALL_TOUCHED);
    const firstBad = Object.keys(errs)[0];
    if (firstBad) {
      formRef.current.querySelector(`[data-field="${firstBad}"]`)?.focus();
      return;
    }
    setStatus("sending");
    setSubmitError("");
    const body = new FormData();
    for (const [k, v] of Object.entries(values)) body.set(k, String(typeof v === "string" ? v.trim() : v));
    body.set("requestId", requestId.current || newRequestId());
    body.set("company", honey);
    if (file && booking.referenceUpload) body.set("reference", file);
    try {
      const res = await fetch("/api/enquiry", { method: "POST", body });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("idle");
        const fieldErrs = data.errors || {};
        if (Object.keys(fieldErrs).length) {
          setErrors(fieldErrs);
          formRef.current.querySelector(`[data-field="${Object.keys(fieldErrs)[0]}"]`)?.focus();
        }
        if (res.status === 409) setSlotsTick((n) => n + 1); // the slot went: show what's left
        setSubmitError(data.error || "Something went wrong. Please try again.");
        return;
      }
      setResult({ reference: data.reference, demo: !!data.demo });
      setStatus("sent");
    } catch {
      setStatus("idle");
      setSubmitError("You seem to be offline. Nothing was sent; check your connection and try again.");
    }
  };

  const reset = () => {
    setValues(empty);
    setFile(null);
    setErrors({});
    setTouched({});
    setSubmitError("");
    setResult(null);
    setSlots(noSlots);
    requestId.current = newRequestId();
    setStatus("idle");
  };

  const err = (k) => (touched[k] && errors[k] ? errors[k] : null);
  const fieldCls = (k) =>
    `mt-2 block w-full border-2 bg-bone px-4 py-3 text-base text-ink placeholder:text-ink/40 outline-none transition-colors focus:border-blood ${err(k) ? "border-blood" : "border-ink"}`;
  const styleName = styles.find((s) => s.id === values.style)?.name;

  return (
    <section id="book" ref={root} aria-label="Final chapter, Make It Permanent" className="relative overflow-hidden bg-blood text-ink">
      {/* ---- the final image, opening like an aperture under the headline ---- */}
      <div data-finale className="relative h-[100svh] min-h-[620px] overflow-hidden bg-ink text-paper">
        <div data-aperture className="absolute inset-0">
          <Image src={finale.img.src} alt={finale.alt} fill sizes="100vw" className="object-cover object-[50%_40%] grayscale-[0.35] contrast-110" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-ink/50" />
          <div aria-hidden="true" className="halftone-lg absolute inset-0 text-ink/40 [mask-image:linear-gradient(180deg,transparent_30%,#000)]" />
        </div>
        <div className="absolute inset-x-0 bottom-0 px-5 pb-12 sm:px-10 sm:pb-16 xl:pl-40">
          <div data-reveal className="flex items-end gap-4">
            <span className="bg-blood px-3 py-2 font-jp text-2xl font-black leading-none text-bone sm:text-3xl">最終章</span>
            <p className="pb-1 font-mono text-xs uppercase tracking-[0.3em] text-paper">Final chapter</p>
          </div>
          <h2 data-headline className="mt-5 font-display text-[clamp(3.6rem,12.5vw,14rem)] uppercase leading-[0.82] tracking-tight">
            Let&apos;s make it <span className="text-blood">permanent.</span>
          </h2>
          <svg aria-hidden="true" viewBox="0 0 600 40" className="mt-2 w-[min(80%,720px)]" preserveAspectRatio="none">
            <path data-stroke pathLength="1" strokeDasharray="1" d="M4 26 C 120 8, 260 34, 380 18 S 560 12, 596 22" fill="none" stroke="#d42a20" strokeWidth="9" strokeLinecap="round" />
          </svg>
        </div>
      </div>

      <div aria-hidden="true" className="halftone-lg halftone-fade-b absolute inset-x-0 top-[100svh] h-[60svh] text-blood-deep" />
      <div id="enquiry" className="relative mx-auto grid max-w-[1600px] scroll-mt-20 gap-12 px-5 pb-24 pt-20 sm:px-10 sm:pt-28 lg:grid-cols-[1fr_1.1fr] lg:gap-16 xl:pl-40">
        <div data-side className="relative">
          <div data-splash aria-hidden="true" className="absolute -right-2 -top-6 w-24 text-ink sm:w-32 lg:right-8">
            <InkSplat seed={34} />
          </div>
          <p className="font-display text-[clamp(2.6rem,5vw,4.6rem)] uppercase leading-[0.88] text-ink">
            Tell Sameer
            <br />
            the story.
          </p>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-bone">
            Pick a free consultation time below. Sameer reads every enquiry personally and confirms your slot, with a rough quote, within three working days.
          </p>

          <dl className="mt-10 grid max-w-lg grid-cols-2 gap-px border-2 border-ink bg-ink font-mono text-[11px] uppercase tracking-[0.14em]">
            {[
              ["Consultation", "Free · 30 min"],
              ["Deposit", "£150, goes toward your session"],
              ["Day rate", "From £650"],
              ["Waitlist", "Currently ~6 weeks"],
            ].map(([k, v]) => (
              <div key={k} className="bg-blood p-4">
                <dt className="text-bone/75">{k}</dt>
                <dd className="mt-1 text-sm font-bold normal-case tracking-normal text-bone">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 max-w-lg text-sm leading-relaxed text-bone/90">
            Healing takes 2–4 weeks. Every client leaves with an aftercare kit and a written guide, and a six-week touch-up check is free.
          </p>

          <div className="mt-10 grid max-w-lg gap-6 sm:grid-cols-2">
            <address className="not-italic">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink">Studio</p>
              <p className="mt-2 leading-relaxed text-bone">
                {studio.name}
                <br />
                {studio.address.map((l) => (
                  <span key={l} className="block">
                    {l}
                  </span>
                ))}
              </p>
              <p className="mt-2 text-bone">
                <a className="underline decoration-ink decoration-2 underline-offset-4 hover:text-ink" href={`tel:${studio.phone.replace(/\s/g, "")}`}>
                  {studio.phone}
                </a>
                <br />
                <a className="underline decoration-ink decoration-2 underline-offset-4 hover:text-ink" href={`mailto:${studio.email}`}>
                  {studio.email}
                </a>
              </p>
            </address>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-ink">Follow the work</p>
              <ul className="mt-2 space-y-1">
                {studio.socials.map((s) => (
                  <li key={s.label}>
                    <a href={s.href} target={s.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="group inline-flex min-h-11 items-center gap-3 font-display text-2xl uppercase text-bone hover:text-ink">
                      <span className="block h-[3px] w-5 bg-ink transition-all group-hover:w-9" aria-hidden="true" />
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* the form, a paper page pinned on the red */}
        <div data-form data-reveal className="relative self-start">
          <div className="relative bg-paper p-5 panel-border sm:p-8">
            <AnimatePresence mode="wait" initial={false}>
              {status !== "sent" ? (
                <motion.form
                  key="form"
                  ref={formRef}
                  onSubmit={submit}
                  noValidate
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  aria-describedby={`${uid}-req`}
                >
                  <div className="flex items-baseline justify-between">
                    <h3 className="font-display text-3xl uppercase leading-none sm:text-4xl">Booking enquiry</h3>
                    <span className="font-jp text-xl text-blood">予約</span>
                  </div>
                  <p id={`${uid}-req`} className="mt-2 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/60">
                    {booking.referenceUpload ? "All fields required except the reference image." : "All fields required."}
                  </p>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <Field id={`${uid}-name`} label="Name" error={err("name")}>
                      <input id={`${uid}-name`} data-field="name" type="text" autoComplete="name" value={values.name} onChange={set("name")} onBlur={blur("name")} aria-invalid={!!err("name")} aria-describedby={err("name") ? `${uid}-name-err` : undefined} className={fieldCls("name")} />
                    </Field>
                    <Field id={`${uid}-email`} label="Email" error={err("email")}>
                      <input id={`${uid}-email`} data-field="email" type="email" inputMode="email" autoComplete="email" value={values.email} onChange={set("email")} onBlur={blur("email")} aria-invalid={!!err("email")} aria-describedby={err("email") ? `${uid}-email-err` : undefined} className={fieldCls("email")} />
                    </Field>
                    <Field id={`${uid}-phone`} label="Phone" error={err("phone")}>
                      <input id={`${uid}-phone`} data-field="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+977 9812345678" value={values.phone} onChange={set("phone")} onBlur={blur("phone")} aria-invalid={!!err("phone")} aria-describedby={err("phone") ? `${uid}-phone-err` : undefined} className={fieldCls("phone")} />
                    </Field>
                  </div>

                  {/* honeypot: hidden from people and screen readers, bots fill it in */}
                  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                    <label htmlFor={`${uid}-company`}>Company</label>
                    <input id={`${uid}-company`} type="text" name="company" tabIndex={-1} autoComplete="off" value={honey} onChange={(e) => setHoney(e.target.value)} />
                  </div>

                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    <Field id={`${uid}-style`} label="Tattoo style" error={err("style")}>
                      <select id={`${uid}-style`} data-field="style" value={values.style} onChange={set("style")} onBlur={blur("style")} aria-invalid={!!err("style")} aria-describedby={err("style") ? `${uid}-style-err` : undefined} className={`${fieldCls("style")} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M6 9l6 6 6-6%22 fill=%22none%22 stroke=%22%230a0a0a%22 stroke-width=%222.5%22/></svg>')] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10`}>
                        <option value="" disabled>
                          Choose a style
                        </option>
                        {styles.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} · {s.jp}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field id={`${uid}-placement`} label="Placement" error={err("placement")}>
                      <select id={`${uid}-placement`} data-field="placement" value={values.placement} onChange={set("placement")} onBlur={blur("placement")} aria-invalid={!!err("placement")} aria-describedby={err("placement") ? `${uid}-placement-err` : undefined} className={`${fieldCls("placement")} appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22><path d=%22M6 9l6 6 6-6%22 fill=%22none%22 stroke=%22%230a0a0a%22 stroke-width=%222.5%22/></svg>')] bg-[length:18px] bg-[right_14px_center] bg-no-repeat pr-10`}>
                        <option value="" disabled>
                          Where on the body?
                        </option>
                        {placements.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <fieldset className="mt-6 border-2 border-ink p-4 sm:p-5">
                    <legend className="px-2 font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
                      Consultation time <span className="font-jp text-sm text-blood">日時</span>
                    </legend>
                    <p className="text-sm text-ink/60">
                      Free, {booking.consultMinutes} minutes, Tue–Sat. Times are Nepal time. Your slot is held until Sameer confirms it.
                    </p>
                    <div className="mt-3 sm:max-w-xs">
                      <Field id={`${uid}-date`} label="Day" error={err("date")}>
                        <input
                          id={`${uid}-date`}
                          data-field="date"
                          type="date"
                          min={range?.min}
                          max={range?.max}
                          value={values.date}
                          onChange={set("date")}
                          onBlur={blur("date")}
                          aria-invalid={!!err("date")}
                          aria-describedby={err("date") ? `${uid}-date-err` : undefined}
                          className={fieldCls("date")}
                        />
                      </Field>
                    </div>

                    <div className="mt-5">
                      <p id={`${uid}-time-label`} className="block font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
                        Time
                      </p>
                      <div
                        role="group"
                        aria-labelledby={`${uid}-time-label`}
                        aria-describedby={`${uid}-slots-msg${err("time") ? ` ${uid}-time-err` : ""}`}
                        aria-busy={slots.state === "loading"}
                        data-field="time"
                        tabIndex={-1}
                        className="mt-2 grid grid-cols-2 gap-2 outline-none min-[420px]:grid-cols-3 sm:grid-cols-4"
                      >
                        {slots.slots.map(({ time, available }) => {
                          const picked = values.time === time;
                          return (
                            <button
                              key={time}
                              type="button"
                              disabled={!available}
                              aria-pressed={picked}
                              aria-label={available ? formatTime(time) : `${formatTime(time)}, already booked`}
                              onClick={() => pickTime(time)}
                              className={`flex min-h-12 flex-col items-center justify-center border-2 px-2 py-1 font-mono text-sm font-bold transition-colors ${
                                !available
                                  ? "cursor-not-allowed border-ink/20 bg-ink/5 text-ink/35"
                                  : picked
                                    ? "border-ink bg-ink text-bone"
                                    : `${err("time") ? "border-blood" : "border-ink"} bg-bone text-ink hover:bg-blood hover:text-bone`
                              }`}
                            >
                              <span className={available ? "" : "line-through"}>{formatTime(time)}</span>
                              {!available && <span className="text-[10px] font-normal uppercase tracking-[0.15em]">Booked</span>}
                            </button>
                          );
                        })}
                        {slots.state === "loading" &&
                          [0, 1, 2, 3].map((i) => <span key={i} aria-hidden="true" className="min-h-12 animate-pulse border-2 border-ink/15 bg-ink/5" />)}
                      </div>
                      <FieldError id={`${uid}-time-err`} msg={err("time")} />
                    </div>

                    <p id={`${uid}-slots-msg`} role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-ink/70">
                      {slots.state === "idle" && !values.date && "Pick a day to see the times."}
                      {slots.state === "loading" && "Checking Sameer's diary…"}
                      {slots.state === "ready" && freeCount > 0 && `${freeCount} free ${freeCount === 1 ? "time" : "times"} on ${formatDate(values.date)}${freeCount < slots.slots.length ? ". Greyed-out times are already booked." : "."}`}
                      {slots.state === "ready" && freeCount === 0 && slots.slots.length > 0 && `Every time on ${formatDate(values.date)} is booked. Try another day.`}
                      {slots.state === "ready" && slots.slots.length === 0 && (slots.message || `No consultation times left on ${formatDate(values.date)}. Try another day.`)}
                      {slots.state === "error" && (
                        <>
                          {slots.message}{" "}
                          <button type="button" onClick={() => setSlotsTick((n) => n + 1)} className="min-h-11 font-bold underline decoration-blood decoration-2 underline-offset-4 hover:text-blood">
                            Try again
                          </button>
                        </>
                      )}
                    </p>
                    {slots.demo && <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/55">Demo: studio hours only, bookings are not connected yet.</p>}
                  </fieldset>

                  <div className="mt-5">
                    <Field id={`${uid}-desc`} label="Your tattoo idea" hint="The story behind it, rough size, colour or black and grey, anything you're unsure about." error={err("description")}>
                      <textarea
                        id={`${uid}-desc`}
                        data-field="description"
                        rows={5}
                        value={values.description}
                        onChange={set("description")}
                        onBlur={blur("description")}
                        aria-invalid={!!err("description")}
                        aria-describedby={`${uid}-desc-hint${err("description") ? ` ${uid}-desc-err` : ""}`}
                        className={`${fieldCls("description")} resize-y`}
                      />
                    </Field>
                  </div>

                  {booking.referenceUpload && (
                  <div className="mt-5">
                    <span className="block font-mono text-[11px] font-bold uppercase tracking-[0.2em]">Reference image (optional)</span>
                    <label
                      htmlFor={`${uid}-file`}
                      className={`mt-2 flex min-h-24 cursor-pointer items-center gap-4 border-2 border-dashed p-3 transition-colors hover:bg-bone focus-within:border-blood ${err("file") ? "border-blood" : "border-ink"}`}
                    >
                      {preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={preview} alt="Your reference image preview" className="h-20 w-20 shrink-0 border-2 border-ink object-cover" />
                      ) : (
                        <span aria-hidden="true" className="grid h-20 w-20 shrink-0 place-items-center border-2 border-ink font-jp text-2xl text-ink/40">
                          絵
                        </span>
                      )}
                      <span className="text-sm leading-snug">
                        <span className="font-bold underline decoration-blood decoration-2 underline-offset-4">{file ? "Change image" : "Upload a reference"}</span>
                        <span className="mt-1 block text-ink/60">{file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : `JPG, PNG, WebP or HEIC, up to ${MAX_MB} MB`}</span>
                      </span>
                      <input id={`${uid}-file`} data-field="file" type="file" accept="image/*" onChange={onFile} className="sr-only" aria-invalid={!!err("file")} aria-describedby={err("file") ? `${uid}-file-err` : undefined} />
                    </label>
                    {file && (
                      <button type="button" onClick={() => { setFile(null); setErrors(validate(values, null)); }} className="mt-2 min-h-11 font-mono text-[11px] uppercase tracking-[0.15em] text-ink/70 underline underline-offset-4 hover:text-blood">
                        Remove image
                      </button>
                    )}
                    <FieldError id={`${uid}-file-err`} msg={err("file")} />
                  </div>
                  )}

                  <div className="mt-5">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                      <input type="checkbox" data-field="adult" checked={values.adult} onChange={set("adult")} onBlur={blur("adult")} aria-invalid={!!err("adult")} aria-describedby={err("adult") ? `${uid}-adult-err` : undefined} className="h-5 w-5 shrink-0 accent-[#d42a20]" />
                      I&apos;m 18 or over and happy to be contacted about this enquiry.
                    </label>
                    <FieldError id={`${uid}-adult-err`} msg={err("adult")} />
                  </div>

                  {submitError && (
                    <p role="alert" className="mt-5 border-2 border-blood-deep bg-bone p-3 text-sm font-medium text-blood-deep">
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={status === "sending"}
                    data-cursor="SEND"
                    className="group mt-7 flex min-h-14 w-full items-center justify-between bg-ink px-6 font-display text-2xl uppercase tracking-wide text-bone transition-colors hover:bg-blood-deep disabled:cursor-wait disabled:opacity-80"
                  >
                    <span>{status === "sending" ? "Inking your request…" : "Send my story"}</span>
                    {status === "sending" ? (
                      <span aria-hidden="true" className="h-5 w-5 animate-spin rounded-full border-2 border-bone border-t-transparent" />
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-6 w-6 transition-transform group-hover:translate-x-1" aria-hidden="true">
                        <path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.4" />
                      </svg>
                    )}
                  </button>
                  <p className="sr-only" role="status" aria-live="polite">
                    {status === "sending" ? "Sending your enquiry" : ""}
                  </p>
                </motion.form>
              ) : (
                <motion.div
                  key="sent"
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, scale: 0.96, clipPath: "circle(0% at 50% 50%)" }}
                  animate={{ opacity: 1, scale: 1, clipPath: "circle(100% at 50% 50%)" }}
                  transition={{ duration: 0.7, ease: [0.77, 0, 0.175, 1] }}
                  className="py-8 text-center"
                >
                  <p className="font-jp text-7xl font-black text-blood">了</p>
                  <h3 className="mt-4 font-display text-5xl uppercase leading-none">Your slot is held.</h3>
                  <p className="mx-auto mt-5 max-w-sm leading-relaxed text-ink/80">
                    Thanks, {values.name.trim().split(" ")[0]}. We&apos;re holding{" "}
                    <strong>
                      {formatDate(values.date)} at {formatTime(values.time)}
                    </strong>{" "}
                    for your {styleName?.toLowerCase()} consultation ({values.placement.toLowerCase()}). Sameer will confirm by email to <strong>{values.email}</strong> within three working days.
                  </p>
                  {result?.reference && !result.demo && (
                    <p className="mx-auto mt-3 max-w-sm font-mono text-sm uppercase tracking-[0.15em]">
                      Reference <strong>{result.reference}</strong>
                    </p>
                  )}
                  {result?.demo && <p className="mx-auto mt-3 max-w-sm font-mono text-[11px] uppercase tracking-[0.15em] text-ink/55">Demo only: n8n isn&apos;t connected, so nothing was booked or sent.</p>}
                  <button type="button" onClick={reset} className="mt-8 inline-flex min-h-11 items-center border-2 border-ink px-5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-ink hover:text-bone">
                    Start another story
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.15em] text-bone">
            Prefer to talk? {studio.phone} · {studio.email}
          </p>
        </div>
      </div>
    </section>
  );
}

function Field({ id, label, hint, error, children }) {
  return (
    <div>
      <label htmlFor={id} className="block font-mono text-[11px] font-bold uppercase tracking-[0.2em]">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink/60">
          {hint}
        </p>
      )}
      {children}
      <FieldError id={`${id}-err`} msg={error} />
    </div>
  );
}

function FieldError({ id, msg }) {
  return (
    <AnimatePresence initial={false}>
      {msg && (
        <motion.p
          id={id}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-2 flex items-start gap-2 text-sm font-medium text-blood-deep"
        >
          <span aria-hidden="true" className="mt-[3px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-blood-deep text-[10px] font-bold text-bone">
            !
          </span>
          {msg}
        </motion.p>
      )}
    </AnimatePresence>
  );
}