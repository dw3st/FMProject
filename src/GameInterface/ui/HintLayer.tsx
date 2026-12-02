import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { hintPosition } from "@/GameInterface/ui/hintPosition";

/** Delay before a hint shows, in ms (user request: rest the mouse on something and see what it is). */
export const HINT_DELAY_MS = 450;

interface Shown { text: string; x: number; y: number; below: boolean }

/** The element under the mouse that carries a hint: `data-hint`, or a `title` (taken over so the browser's slow,
 *  unstyled tooltip never shows, and given back when the mouse leaves). */
function hintTarget(el: Element | null): HTMLElement | null {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (!(n instanceof HTMLElement || n instanceof SVGElement)) continue;
    const h = n as HTMLElement;
    if (h.dataset.hint || h.getAttribute("title") || h.dataset.hintTitle) return h;
  }
  return null;
}

function takeTitle(el: HTMLElement): string {
  const title = el.getAttribute("title");
  if (title) {
    el.dataset.hintTitle = title;
    el.removeAttribute("title");
  }
  return el.dataset.hint || el.dataset.hintTitle || "";
}

/** One shared hint box for the whole page: every `title` and `data-hint` shows as a small styled box after
 *  `HINT_DELAY_MS` of rest. Mounted once by `createPage`. */
export function HintLayer() {
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let current: HTMLElement | null = null;
    const clear = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      setShown(null);
    };
    const restore = (el: HTMLElement | null) => {
      if (el && el.dataset.hintTitle && !el.getAttribute("title")) {
        el.setAttribute("title", el.dataset.hintTitle);
        delete el.dataset.hintTitle;
      }
    };
    const over = (e: MouseEvent) => {
      const target = hintTarget(e.target as Element);
      if (target === current) return;
      restore(current);
      current = target;
      clear();
      if (!target) return;
      const text = takeTitle(target).trim();
      if (!text) return;
      timer = setTimeout(() => {
        if (!target.isConnected) return;
        const r = target.getBoundingClientRect();
        setShown({ text, ...hintPosition(r, window.innerWidth, window.innerHeight) });
      }, HINT_DELAY_MS);
    };
    const leaveAll = () => { restore(current); current = null; clear(); };
    document.addEventListener("mouseover", over, true);
    document.addEventListener("mousedown", leaveAll, true);
    document.addEventListener("scroll", leaveAll, true);
    window.addEventListener("blur", leaveAll);
    document.documentElement.addEventListener("mouseleave", leaveAll);
    return () => {
      leaveAll();
      document.removeEventListener("mouseover", over, true);
      document.removeEventListener("mousedown", leaveAll, true);
      document.removeEventListener("scroll", leaveAll, true);
      window.removeEventListener("blur", leaveAll);
      document.documentElement.removeEventListener("mouseleave", leaveAll);
    };
  }, []);

  if (!shown) return null;
  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[100000] max-w-[320px] rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground shadow-lg whitespace-pre-line"
      style={{ left: shown.x, top: shown.y, transform: `translate(-50%, ${shown.below ? "0" : "-100%"})` }}
    >
      {shown.text}
    </div>,
    document.body,
  );
}
