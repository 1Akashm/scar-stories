"use client";
import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { gsap, SplitText, useGSAP, MQ } from "@/lib/gsap";
import { finale, placements, studio, styles } from "@/data/content";
import { InkSplat } from "./Ink";

const MAX_MB = 10;
const empty = { name: "", email: "", style: "", placement: "", description: "", adult: false };

function validate(v, file) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Tell us what to call you.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = "That email doesn't look right. Check for a typo?";
  if (!v.style) e.style = "Pick the closest style, or Custom if you're not sure.";
  if (!v.placement) e.placement = "Where on the body? 'Not sure yet' is a fine answer.";
  if (v.description.trim().length < 20) e.description = `A little more, please: at least 20 characters (${v.description.trim().length}/20).`;
  if (file && !file.type.startsWith("image/")) e.file = "Reference must be an image (JPG, PNG, WebP, HEIC).";
  if (file && file.size > MAX_MB * 1024 * 1024) e.file = `That image is over ${MAX_MB} MB. Try a smaller one.`;
  if (!v.adult) e.adult = "We only tattoo clients aged 18 and over.";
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
          .timeline({ scrollTrigger: { trigger: q("[data-side]")[0], start: "top 85%", once: true } })
          .from(q("[data-splash]"), { scale: 0, duration: 0.7, stagger: 0.1, ease: "back.out(2.5)" })
          .from(q("[data-side] > *"), { x: -30, autoAlpha: 0, stagger: 0.08, duration: 0.7 }, 0.1);
        gsap.from(q("[data-form]"), { y: 80, rotate: 2, autoAlpha: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: q("[data-form]")[0], start: "top 90%", once: true } });
        // ink spreads up from the bottom as the chapter arrives
        gsap.fromTo(root.current, { clipPath: "circle(30% at 50% 100%)" }, { clipPath: "circle(150% at 50% 100%)", ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 25%", scrub: true } });
        return () => split.revert();
      });
    },
    { scope: root }
  );

  const set = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    const next = { ...values, [k]: val };
    setValues(next);
    if (touched[k]) setErrors(validate(next, file));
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
    setTouched({ name: true, email: true, style: true, placement: true, description: true, adult: true, file: true });
    const firstBad = Object.keys(errs)[0];
    if (firstBad) {
      formRef.current.querySelector(`[data-field="${firstBad}"]`)?.focus();
      return;
    }
    setStatus("sending");
    // Frontend MVP: nothing leaves the browser.
    // To go live, POST a FormData(values + file) to your form service here
    // (e.g. Formspree, Basin or your own API route) and handle its response.
    await new Promise((r) => setTimeout(r, 1200));
    setStatus("sent");
  };

  const reset = () => {
    setValues(empty);
    setFile(null);
    setErrors({});
    setTouched({});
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
            Sameer reads every enquiry personally and replies within three working days with consult times and a rough quote.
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
                    All fields required except the reference image.
                  </p>

                  <div className="mt-6 grid gap-5 sm:grid-cols-2">
                    <Field id={`${uid}-name`} label="Name" error={err("name")}>
                      <input id={`${uid}-name`} data-field="name" type="text" autoComplete="name" value={values.name} onChange={set("name")} onBlur={blur("name")} aria-invalid={!!err("name")} aria-describedby={err("name") ? `${uid}-name-err` : undefined} className={fieldCls("name")} />
                    </Field>
                    <Field id={`${uid}-email`} label="Email" error={err("email")}>
                      <input id={`${uid}-email`} data-field="email" type="email" inputMode="email" autoComplete="email" value={values.email} onChange={set("email")} onBlur={blur("email")} aria-invalid={!!err("email")} aria-describedby={err("email") ? `${uid}-email-err` : undefined} className={fieldCls("email")} />
                    </Field>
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

                  <div className="mt-5">
                    <Field id={`${uid}-desc`} label="The story" hint="What it means, rough size, colour or black and grey, anything you're unsure about." error={err("description")}>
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

                  <div className="mt-5">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                      <input type="checkbox" data-field="adult" checked={values.adult} onChange={set("adult")} onBlur={blur("adult")} aria-invalid={!!err("adult")} aria-describedby={err("adult") ? `${uid}-adult-err` : undefined} className="h-5 w-5 shrink-0 accent-[#d42a20]" />
                      I&apos;m 18 or over and happy to be contacted about this enquiry.
                    </label>
                    <FieldError id={`${uid}-adult-err`} msg={err("adult")} />
                  </div>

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
                  <h3 className="mt-4 font-display text-5xl uppercase leading-none">Your story is in the queue.</h3>
                  <p className="mx-auto mt-5 max-w-sm leading-relaxed text-ink/80">
                    Thanks, {values.name.trim().split(" ")[0]}. Sameer will reply to <strong>{values.email}</strong> within three working days about your {styleName?.toLowerCase()} piece ({values.placement.toLowerCase()}).
                  </p>
                  <p className="mx-auto mt-3 max-w-sm font-mono text-[11px] uppercase tracking-[0.15em] text-ink/55">Demo only: this enquiry was not sent anywhere.</p>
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
