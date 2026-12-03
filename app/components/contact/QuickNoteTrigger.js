"use client";

import { SendStateIcon } from "@stateglyph/react";
import { contactOpenEvent } from "@/app/lib/contactEvents";

/** Minimal trigger button opening the QuickNoteDrawer modal. */
export default function QuickNoteTrigger({
  className = "",
  label = "Send a note",
}) {
  return (
    <button
      type="button"
      onClick={(event) => {
        window.dispatchEvent(
          new CustomEvent(contactOpenEvent, {
            detail: { trigger: event.currentTarget },
          }),
        );
      }}
      data-ph-capture-attribute-action="quick-note-open"
      className={`ui-press inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground ${className}`}
    >
      <SendStateIcon state="idle" size={13} />
      <span>{label}</span>
    </button>
  );
}
