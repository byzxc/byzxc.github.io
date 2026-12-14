import React, { useEffect, useRef } from "react";
import { prefersReducedMotion, hasFinePointer } from "../lib/motion";

// A button whose fill reaches toward the cursor like a liquid, through the
// "venom-goo" SVG filter defined in App. Three blobs trail the pointer at
// different speeds and merge with the button body; when the pointer goes
// away they slide back inside. Touch and reduced motion: a normal button.

const REACH = 90; // how far outside the button the pointer is still felt
const STRETCH = 30; // how far the blobs may leave the button edge
const BLOBS = [0.24, 0.15, 0.09]; // follow speed of each blob

export function VenomFilter() {
  return (
    <svg className="sr-only-svg" aria-hidden="true" focusable="false" width="0" height="0">
      <defs>
        <filter id="venom-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

export default function VenomLink({ className = "", children, ...rest }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !hasFinePointer()) return undefined;
    const blobs = Array.from(el.querySelectorAll(".venom__blob"));
    const pos = BLOBS.map(() => ({ x: 0, y: 0 }));
    const target = { x: 0, y: 0 };
    let frame = 0;

    const tick = () => {
      frame = 0;
      let moving = false;
      for (let i = 0; i < blobs.length; i += 1) {
        const p = pos[i];
        p.x += (target.x - p.x) * BLOBS[i];
        p.y += (target.y - p.y) * BLOBS[i];
        if (Math.abs(target.x - p.x) + Math.abs(target.y - p.y) > 0.3) moving = true;
        blobs[i].style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
      }
      if (moving) frame = window.requestAnimationFrame(tick);
    };

    const onMove = (e) => {
      const box = el.getBoundingClientRect();
      const cx = box.left + box.width / 2;
      const cy = box.top + box.height / 2;
      const near =
        e.clientX > box.left - REACH &&
        e.clientX < box.right + REACH &&
        e.clientY > box.top - REACH &&
        e.clientY < box.bottom + REACH;
      let tx = 0;
      let ty = 0;
      if (near) {
        const limitX = box.width / 2 + STRETCH;
        const limitY = box.height / 2 + STRETCH;
        tx = Math.max(-limitX, Math.min(limitX, e.clientX - cx));
        ty = Math.max(-limitY, Math.min(limitY, e.clientY - cy));
      }
      if (tx !== target.x || ty !== target.y) {
        target.x = tx;
        target.y = ty;
        if (!frame) frame = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <a ref={ref} className={`${className} btn--venom`} {...rest}>
      <span className="venom__goo" aria-hidden="true">
        <span className="venom__body" />
        <span className="venom__blob venom__blob--1" />
        <span className="venom__blob venom__blob--2" />
        <span className="venom__blob venom__blob--3" />
      </span>
      <span className="venom__label">{children}</span>
    </a>
  );
}
