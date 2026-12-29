import { useEffect, useRef } from "react";

// Shared helpers for the decorative effects. Every effect checks these so that
// people who ask their system for less motion, or who browse by touch, get a
// calm, static page.

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

export function hasFinePointer() {
  return typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)").matches
    : false;
}

// Gently tilts an element toward the pointer, like a card under a light.
// It writes CSS custom properties (--rx, --ry, --mx, --my) and leaves the
// actual transform to the stylesheet.
export function useTilt(maxDeg = 3) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return undefined;

    let frame = 0;
    let next = null;

    const apply = () => {
      frame = 0;
      if (!next) return;
      el.style.setProperty("--rx", `${next.rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${next.ry.toFixed(2)}deg`);
      el.style.setProperty("--mx", `${next.mx.toFixed(1)}%`);
      el.style.setProperty("--my", `${next.my.toFixed(1)}%`);
    };

    const onMove = (e) => {
      const rect = el.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      next = { rx: (0.5 - y) * maxDeg * 2, ry: (x - 0.5) * maxDeg * 2, mx: x * 100, my: y * 100 };
      el.classList.add("is-tilting");
      if (!frame) frame = requestAnimationFrame(apply);
    };

    const onLeave = () => {
      next = { rx: 0, ry: 0, mx: 50, my: 50 };
      el.classList.remove("is-tilting");
      if (!frame) frame = requestAnimationFrame(apply);
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [maxDeg]);

  return ref;
}

// Calls onEnter once, the first time the element scrolls into view.
export function useInView(onEnter, threshold = 0.3) {
  const ref = useRef(null);
  const callback = useRef(onEnter);
  callback.current = onEnter;

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      callback.current(el);
      return undefined;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          callback.current(el);
          observer.disconnect();
        }
      });
    }, { threshold });
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return ref;
}

// phones and other touch screens, which get a lighter version of the moving
// backgrounds
export function isPhone() {
  return (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || window.innerWidth < 760;
}

// devices with little memory or few cores, which get still versions instead
export function isLowEnd() {
  const mem = window.navigator.deviceMemory;
  const cores = window.navigator.hardwareConcurrency;
  return (mem && mem <= 4) || (cores && cores <= 4);
}
