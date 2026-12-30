import React, { useEffect, useState } from "react";
import { Link } from "../lib/router";
import { profile } from "../data/profile";
import { DownloadIcon } from "./Icons";

export default function Nav({ items, page, active }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [page]);

  // One mark at a time: on the home page the section you're reading, and on
  // any other page that page.
  const isActive = (item) => {
    if (page === "home") return Boolean(item.section) && active === item.section;
    if (item.pages) return item.pages.some((p) => page === p || page.startsWith(`${p}:`));
    return false;
  };

  return (
    <header className={`nav${scrolled ? " nav--scrolled" : ""}`}>
      <div className="container nav__inner">
        <Link className="nav__brand" to="/" onClick={() => setOpen(false)}>
          <span className="nav__name">Darren Lin</span>
          <span className="nav__dot" aria-hidden="true" />
        </Link>

        <button
          className="nav__toggle"
          type="button"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav id="nav-menu" className={`nav__menu${open ? " is-open" : ""}`} aria-label="Pages">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={isActive(item) ? "is-active" : undefined}
              aria-current={isActive(item) ? (page === "home" ? "true" : "page") : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <a className="nav__resume" href={profile.resume} download onClick={() => setOpen(false)}>
            <DownloadIcon />
            Résumé
          </a>
        </nav>
      </div>
    </header>
  );
}
