"use client";

import { useSyncExternalStore } from "react";

export const blueprintClassName = "blueprint-mode";
export const blueprintStorageKey = "portfolio-blueprint";

function getSnapshot() {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains(blueprintClassName);
}

function getServerSnapshot() {
  return false;
}

function subscribe(callback) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
  return () => observer.disconnect();
}

export function useBlueprint() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setBlueprint(enabled) {
  if (typeof document === "undefined") return;
  const next = Boolean(enabled);
  document.documentElement.classList.toggle(blueprintClassName, next);
  try {
    if (next) window.sessionStorage.setItem(blueprintStorageKey, "1");
    else window.sessionStorage.removeItem(blueprintStorageKey);
  } catch {
    // Session storage availability is optional.
  }
}

export function toggleBlueprint() {
  setBlueprint(!getSnapshot());
}
