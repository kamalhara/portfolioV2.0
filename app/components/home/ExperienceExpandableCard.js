"use client";

import { useId, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";

/** Spring-animated expandable experience card replacing native details jump. */
export default function ExperienceExpandableCard({ experience }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const reducedMotion = useReducedMotion();

  return (
    <div
      className={`-mx-3 rounded-2xl border px-3 py-2.5 transition-colors duration-200 ${
        open
          ? "border-border bg-card/70"
          : "border-transparent hover:border-border/70 hover:bg-card/45"
      }`}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full cursor-pointer items-start gap-4 text-left transition-opacity duration-200 hover:opacity-90 max-[480px]:gap-3"
      >
        <Image
          src={experience.logo}
          alt={`${experience.company} company logo`}
          width={44}
          height={44}
          className="size-11 shrink-0 rounded-xl border border-border object-cover"
        />
        <span className="min-w-0 flex-1">
          <span>{experience.role}</span>{" "}
          <span className="text-muted-foreground">·</span> {experience.company}
          <small className="block text-[13px] text-muted-foreground">
            {experience.duration}
          </small>
        </span>
        <span className="inline-flex items-center gap-2.5 whitespace-nowrap text-[13px] text-muted-foreground max-[480px]:text-[11px]">
          Remote
          <motion.span
            aria-hidden="true"
            animate={{ rotate: open ? 180 : 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 320, damping: 26 }
            }
            className="inline-flex items-center justify-center"
          >
            <ChevronDown size={15} />
          </motion.span>
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            initial={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={
              reducedMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }
            }
            exit={reducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    height: { type: "spring", stiffness: 280, damping: 28 },
                    opacity: { duration: 0.2 },
                  }
            }
            className="overflow-hidden"
          >
            <div className="ml-15 max-w-147.5 pt-4 pb-1 text-sm leading-[1.8] text-muted-foreground max-[480px]:ml-0">
              <p>{experience.description}</p>
              {experience.details && (
                <p className="mt-3">{experience.details}</p>
              )}
              {experience.highlights?.length > 0 && (
                <ul className="mt-4 grid gap-2 border-t border-border pt-4">
                  {experience.highlights.map((highlight) => (
                    <li key={highlight} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-2.5 size-1 shrink-0 rounded-full bg-muted-foreground"
                      />
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              )}
              <ul
                aria-label={`Technologies used at ${experience.company}`}
                className="mt-5 flex flex-wrap gap-2"
              >
                {experience.skills.map((skill) => (
                  <li
                    key={skill}
                    className="rounded-md border border-border bg-card px-2.5 py-0.5 text-[11px] [font-family:var(--font-geist-mono)]"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
              <a
                className="mt-3 inline-block text-foreground underline underline-offset-4"
                href={experience.link}
                target="_blank"
                rel="noopener noreferrer"
                data-ph-capture-attribute-action="experience-link"
                data-ph-capture-attribute-company={experience.company}
              >
                Visit {experience.company}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
