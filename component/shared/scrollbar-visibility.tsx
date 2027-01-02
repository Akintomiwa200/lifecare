"use client";

import { useEffect } from "react";

export function ScrollbarVisibility() {
  useEffect(() => {
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    function onScroll(event: Event) {
      const target = event.target === document
        ? document.documentElement
        : event.target instanceof Element ? event.target : null;
      if (!target || target.classList.contains("hide-scrollbar")) return;
      target.classList.add("scrollbar-active");
      const previous = timers.get(target);
      if (previous) clearTimeout(previous);
      timers.set(target, setTimeout(() => {
        target.classList.remove("scrollbar-active");
        timers.delete(target);
      }, 900));
    }
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, true);
      timers.forEach((timer, target) => {
        clearTimeout(timer);
        target.classList.remove("scrollbar-active");
      });
    };
  }, []);
  return null;
}
