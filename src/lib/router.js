import React, { useEffect, useState } from "react";

// A small router for the site's pages. Each stop on the journey has its own
// address (byzxc.github.io/psa/ and so on). The build copies index.html into a
// folder for each page (scripts/pages.js), so these links work when shared or
// reloaded on GitHub Pages without any server setup.

export const PAGES = [
  { key: "home", path: "/", title: "Darren Lin · Software Engineer" },
  { key: "toppan", path: "/toppan/", title: "Toppan Ecquaria · Darren Lin" },
  { key: "psa", path: "/psa/", title: "PSA Singapore · Darren Lin" },
  { key: "digipen", path: "/digipen/", title: "SIT-DigiPen · Darren Lin" },
  { key: "notes", path: "/notes/", title: "Writing · Darren Lin" },
];

// A note has its own page at /notes/<slug>/; its page key is "note:<slug>".
const NOTE = /^\/notes\/([a-z0-9-]+)\/$/;

const byKey = Object.fromEntries(PAGES.map((p) => [p.key, p]));
export const pagePath = (key) => (key.startsWith("note:") ? `/notes/${key.slice(5)}/` : (byKey[key] || byKey.home).path);

function fromPath(pathname) {
  let p = (pathname || "/").replace(/index\.html$/, "");
  if (!p.endsWith("/")) p += "/";
  const note = p.match(NOTE);
  if (note) return `note:${note[1]}`;
  const page = PAGES.find((x) => x.path === p);
  return page ? page.key : "home";
}

let current = typeof window === "undefined" ? "home" : fromPath(window.location.pathname);
let pendingHash = typeof window === "undefined" ? "" : window.location.hash.slice(1);
const listeners = new Set();

const emit = () => listeners.forEach((fn) => fn(current));

// go to a page, and optionally to a section on it ("/#contact")
export function navigate(to) {
  const [path, hash = ""] = to.split("#");
  const key = path ? fromPath(path) : current;
  pendingHash = hash;
  if (key === current) {
    if (hash) scrollToHash();
    else window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }
  current = key;
  try {
    window.history.pushState({ page: key }, "", pagePath(key) + (hash ? `#${hash}` : ""));
  } catch {
    // some embedded previews don't allow changing the address; the page still changes
  }
  emit();
}

// called by the app once the new page has rendered
export function scrollToHash() {
  const id = pendingHash;
  pendingHash = "";
  const el = id && document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  else window.scrollTo({ top: 0, behavior: "instant" });
}

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    const key = fromPath(window.location.pathname);
    pendingHash = window.location.hash.slice(1);
    if (key !== current) {
      current = key;
      emit();
    }
  });
}

export function useRoute() {
  const [page, setPage] = useState(current);
  useEffect(() => {
    listeners.add(setPage);
    setPage(current);
    return () => listeners.delete(setPage);
  }, []);
  return page;
}

// a link that changes page without reloading, so the journey can travel
export function Link({ to, onClick, children, ...rest }) {
  const [path, hash] = to.split("#");
  const href = (path ? pagePath(fromPath(path)) : "") + (hash ? `#${hash}` : "");
  return (
    <a
      href={href}
      onClick={(e) => {
        if (onClick) onClick(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
