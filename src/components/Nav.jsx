import React, { useEffect, useState } from "react";
import { Link } from "../lib/router";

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

  const isActive = (item) => {
    if (item.section) return active === item.section && (!item.page || item.page === page);
    return item.page === page;
  };

  return (
    <header className={`nav${scrolled ? " nav--scrolled" : ""}`}>
      <div className="container nav__inner">
        <Link className="nav__brand" to="/" onClick={() => setOpen(false)}>
          <span className="nav__mark" aria-hidden="true">
            DL
          </span>
          <span className="nav__name">Darren Lin</span>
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
              aria-current={isActive(item) ? (item.section ? "true" : "page") : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
