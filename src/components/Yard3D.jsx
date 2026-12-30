import React, { useEffect, useRef, useState } from "react";
import { createYard } from "../lib/yard3d";
import { prefersReducedMotion, isPhone, isLowEnd } from "../lib/motion";
import steelDetail from "../assets/yard/steel-detail.jpg";
import steelNormal from "../assets/yard/steel-normal.jpg";
import concreteDetail from "../assets/yard/concrete-detail.jpg";
import concreteNormal from "../assets/yard/concrete-normal.jpg";
import paintDetail from "../assets/yard/paint-detail.jpg";
import skyReflect from "../assets/yard/sky-reflect.png";

// the surface pictures, loaded with the yard and added as each arrives
const PICTURES = [
  ["steelD", steelDetail],
  ["steelN", steelNormal],
  ["groundD", concreteDetail],
  ["groundN", concreteNormal],
  ["paintD", paintDetail],
  ["sky", skyReflect],
];

// The 3D container yard on the PSA page. It turns slowly by itself; drag
// sideways to turn it yourself. It only draws while it's on screen.
// A still of the yard, for browsers that can't run WebGL and while it loads.
export function YardStill({ note }) {
  return (
    <figure className="yard3d__still">
      <img src="/yard-still.jpg" alt="The 3D container yard: a ship at the quay, a gantry crane over stacks of containers, and light masts" />
      {note && <figcaption>{note}</figcaption>}
    </figure>
  );
}

export default function Yard3D() {
  const ref = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const phone = isPhone();
    let gl = null;
    let yard = null;
    try {
      gl = canvas.getContext("webgl", { antialias: true, alpha: false, powerPreference: "low-power" });
      yard = gl && createYard(gl, { shadowSize: phone ? 1024 : 2048, lite: phone });
    } catch (err) {
      // shown in the browser's developer console, to help track down a device that can't draw it
      window.console.warn("3D yard could not start:", err && err.message ? err.message : err);
      yard = null;
    }
    if (!yard) {
      if (!gl) window.console.warn("3D yard could not start: this browser has no WebGL");
      setFailed(true);
      return undefined;
    }

    // everything moves on phones too, at fewer frames a second; only people who
    // ask their device for less motion get a still yard
    const still = prefersReducedMotion();
    const fps = phone ? (isLowEnd() ? 20 : 30) : 60;
    const view = { yaw: 2.5, pitch: 0.5, time: 3 };
    let visible = false;
    let frame = 0;
    let last = 0;
    let idleUntil = 0;
    let drag = null;

    const size = () => {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      yard.resize(canvas.width, canvas.height);
      yard.render(view);
    };

    const loop = (now) => {
      frame = 0;
      if (!visible || document.hidden) return;
      frame = window.requestAnimationFrame(loop);
      const gap = last ? now - last : 0;
      if (last && gap < 1000 / fps - 2) return;
      last = now;
      const dt = Math.min(gap, 100) / 1000;
      view.time += dt;
      if (!drag && now > idleUntil) view.yaw += dt * 0.07;
      yard.render(view);
    };
    const start = () => {
      if (still) {
        yard.render(view);
        return;
      }
      if (!frame) {
        last = 0;
        frame = window.requestAnimationFrame(loop);
      }
    };

    const io =
      "IntersectionObserver" in window
        ? new IntersectionObserver((entries) => {
            visible = entries.some((e) => e.isIntersecting);
            if (visible) start();
          })
        : null;
    if (io) io.observe(canvas);
    else {
      visible = true;
      start();
    }

    const onDown = (e) => {
      drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!drag) return;
      view.yaw = drag.yaw - (e.clientX - drag.x) * 0.006;
      view.pitch = Math.min(0.95, Math.max(0.22, drag.pitch + (e.clientY - drag.y) * 0.004));
      if (still) yard.render(view);
    };
    const onUp = () => {
      drag = null;
      idleUntil = window.performance.now() + 4000;
    };
    const onVisible = () => !document.hidden && visible && start();
    const onLost = (e) => {
      e.preventDefault();
      setFailed(true);
    };

    let gone = false;
    PICTURES.forEach(([name, url]) => {
      const img = new window.Image();
      img.onload = () => {
        if (gone) return;
        yard.setImage(name, img);
        if (still || !visible) yard.render(view);
      };
      img.src = url;
    });

    size();
    const ro = "ResizeObserver" in window ? new window.ResizeObserver(size) : null;
    if (ro) ro.observe(canvas);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("webglcontextlost", onLost);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.cancelAnimationFrame(frame);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("webglcontextlost", onLost);
      document.removeEventListener("visibilitychange", onVisible);
      gone = true;
      yard.dispose();
    };
  }, []);

  if (failed) return <YardStill note="Your browser can't run the 3D view, so here's a still of the yard." />;
  return (
    <>
      <canvas ref={ref} role="img" aria-label="A 3D container yard with a gantry crane lifting a container, trucks, a quay crane and a ship" />
      <span className="yard3d__hint">Drag to turn</span>
    </>
  );
}
