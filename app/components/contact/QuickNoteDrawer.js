"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SendStateIcon } from "@stateglyph/react";
import { Mail, X } from "lucide-react";
import { portfolio } from "@/app/data/portfolio";
import { contactOpenEvent } from "@/app/lib/contactEvents";
import { lockDialogScroll } from "@/app/lib/dialogViewport";

/** Modal drawer triggered via contactOpenEvent with StateGlyph SendStateIcon feedback. */
export default function QuickNoteDrawer() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [sendState, setSendState] = useState("idle");
  const [error, setError] = useState("");
  const [mailtoFallback, setMailtoFallback] = useState("");
  const triggerRef = useRef(null);
  const inputRef = useRef(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const onOpen = (event) => {
      triggerRef.current = event.detail?.trigger ?? null;
      setOpen(true);
      setSendState("idle");
      setError("");
      setMailtoFallback("");
    };
    window.addEventListener(contactOpenEvent, onOpen);
    return () => window.removeEventListener(contactOpenEvent, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const unlock = lockDialogScroll();
    const frame = window.requestAnimationFrame(() =>
      inputRef.current?.focus({ preventScroll: true }),
    );
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      unlock();
      triggerRef.current?.focus?.({ preventScroll: true });
    };
  }, [open]);

  async function onSubmit(event) {
    event.preventDefault();
    if (sendState === "sending") return;
    setSendState("sending");
    setError("");
    setMailtoFallback("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, website }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        setSendState("error");
        setError(payload?.error || "Could not send note.");
        return;
      }

      if (payload?.delivered) {
        setSendState("sent");
        setName("");
        setEmail("");
        setMessage("");
      } else if (payload?.mailtoUrl) {
        setSendState("sent");
        setMailtoFallback(payload.mailtoUrl);
      }
    } catch {
      setSendState("error");
      setError("Network error. You can email kamalhara7@gmail.com directly.");
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="quick-note-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.18 }}
          data-click-sound="dismiss"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpen(false);
          }}
          className="fixed inset-0 z-9999 flex items-center justify-center overflow-y-auto bg-black/30 p-4 backdrop-blur-sm dark:bg-black/50"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-note-title"
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }
            }
            transition={{ duration: reduceMotion ? 0 : 0.22 }}
            className="w-full max-w-md rounded-3xl border border-border bg-card p-5 text-foreground shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] tracking-[.14em] text-muted-foreground uppercase [font-family:var(--font-geist-mono)]">
                  Direct note
                </p>
                <h2
                  id="quick-note-title"
                  className="mt-0.5 text-lg font-medium tracking-[-0.03em]"
                >
                  Message Kamal
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close message dialog"
                onClick={() => setOpen(false)}
                className="ui-press inline-flex size-8 cursor-pointer items-center justify-center rounded-full border border-border text-muted-foreground hover:text-foreground"
              >
                <X size={15} />
              </button>
            </div>

            {sendState === "sent" ? (
              <div className="mt-5 space-y-3 rounded-2xl border border-border bg-background/70 p-4 text-sm">
                <div className="flex items-center gap-2 font-medium text-foreground">
                  <SendStateIcon state="sent" size={16} />
                  {mailtoFallback
                    ? "Ready to open in your email app"
                    : "Note delivered"}
                </div>
                <p className="text-xs leading-[1.6] text-muted-foreground">
                  {mailtoFallback
                    ? "Server mail delivery isn't configured yet, so click below to open your pre-filled email directly."
                    : `Thanks for reaching out — Kamal will reply to ${email || "your inbox"} soon.`}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {mailtoFallback && (
                    <a
                      href={mailtoFallback}
                      className="project-action project-action-primary"
                    >
                      <Mail size={13} />
                      Open Email App
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="project-action cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={onSubmit} className="mt-4 space-y-3">
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(event) => setWebsite(event.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />
                <div className="grid grid-cols-2 gap-2.5 max-[480px]:grid-cols-1">
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                      Name
                    </span>
                    <input
                      ref={inputRef}
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder="Alex"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-border-strong focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                      Email
                    </span>
                    <input
                      type="email"
                      required
                      maxLength={160}
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="alex@company.com"
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-border-strong focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-muted-foreground [font-family:var(--font-geist-mono)]">
                    Message
                  </span>
                  <textarea
                    required
                    rows={4}
                    minLength={5}
                    maxLength={1500}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Role details, project scope, or quick hello..."
                    className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-border-strong focus:outline-none"
                  />
                </label>

                {error && (
                  <p
                    role="alert"
                    className="text-xs text-[var(--color-destructive)]"
                  >
                    {error}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <a
                    href={`mailto:${portfolio.email}`}
                    className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Or email directly
                  </a>
                  <button
                    type="submit"
                    disabled={sendState === "sending"}
                    className="project-action project-action-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <SendStateIcon state={sendState} size={14} />
                    {sendState === "sending" ? "Sending..." : "Send note"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
