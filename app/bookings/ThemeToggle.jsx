"use client";
import React, { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

// Light / dark switch for the bookings pages. The choice is remembered in this browser; the first time it follows the
// device setting. Dark mode works by adding the "abs-dark" class to <html> (colours are defined in globals.css), and the
// class is removed again when the user leaves the bookings pages so the Cost simulator keeps its own look.
const KEY = "abs-theme";
const CHANGED = "abs-theme-change"; // fired in this tab when the switch is used (the "storage" event only reaches other tabs)
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readDark() {
  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  return saved ? saved === "dark" : Boolean(window.matchMedia?.(DARK_QUERY).matches);
}

function subscribe(onChange) {
  const media = window.matchMedia?.(DARK_QUERY);
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  media?.addEventListener?.("change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
    media?.removeEventListener?.("change", onChange);
  };
}

export default function ThemeToggle() {
  // Light on the server and the first paint, then the saved or device choice.
  const dark = useSyncExternalStore(subscribe, readDark, () => false);

  useEffect(() => () => document.documentElement.classList.remove("abs-dark", "abs-light"), []);

  useEffect(() => {
    document.documentElement.classList.toggle("abs-dark", dark);
    document.documentElement.classList.toggle("abs-light", !dark);
  }, [dark]);

  const flip = () => {
    try { localStorage.setItem(KEY, dark ? "light" : "dark"); } catch {}
    window.dispatchEvent(new Event(CHANGED));
  };

  return (
    <button
      type="button"
      onClick={flip}
      title={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700"
    >
      {dark ? <Sun size={16} /> : <Moon size={16} />}
      {dark ? "Light" : "Dark"}
    </button>
  );
}
