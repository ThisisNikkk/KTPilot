"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useLinkStatus } from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

function usePublicScroll(menuOpen: boolean) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setEnabled(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (menuOpen || !enabled) return;
    const scroll = new Lenis({
      autoRaf: true,
      lerp: 0.085,
      syncTouch: true,
      syncTouchLerp: 0.085,
      anchors: true,
      stopInertiaOnNavigate: true,
    });
    return () => scroll.destroy();
  }, [menuOpen, enabled]);
}

export function PublicMenu({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [open, setOpen] = useState(false);
  usePublicScroll(open);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const desktop = window.matchMedia("(min-width: 951px)");
    const close = () => setOpen(false);
    const nav = button.current!.closest("nav")!;
    const background = nav
      .closest(".frame")!
      .querySelectorAll<HTMLElement>(":scope > main, :scope > footer");
    background.forEach((el) => (el.inert = true));
    const dismiss = (event: MouseEvent) => {
      const link =
        event.target instanceof Element ? event.target.closest("a") : null;
      if (link) {
        // Keep the old page covered until the destination replaces this menu.
        if (link.pathname !== location.pathname) return;
        background.forEach((el) => (el.inert = false));
        close();
        return;
      }
      if (
        event.target === nav ||
        event.target === nav.querySelector(".publicLinks")
      ) {
        close();
        button.current?.focus({ preventScroll: true });
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        close();
        button.current?.focus({ preventScroll: true });
      }
    };
    desktop.addEventListener("change", close);
    nav.addEventListener("click", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      desktop.removeEventListener("change", close);
      nav.removeEventListener("click", dismiss);
      background.forEach((el) => (el.inert = false));
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <>
      <button
        ref={button}
        disabled={!ready}
        className="menuToggle"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="publicLinks"
        onClick={() => setOpen(!open)}
      >
        <span />
        <span />
        <span />
      </button>
      <div id="publicLinks" className="publicLinks">
        {children}
      </div>
    </>
  );
}

export function PageLabel({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span aria-busy={pending}>{children}</span>;
}
