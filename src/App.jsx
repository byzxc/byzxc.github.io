import React, { Suspense, lazy, useEffect, useRef, useState } from "react";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import About from "./components/About";
import Experience from "./components/Experience";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Notes, { hasNotes } from "./components/Notes";
import Education from "./components/Education";
import Contact from "./components/Contact";
import Chapters from "./components/Chapters";
import StopHeader from "./components/StopHeader";
import StopNav from "./components/StopNav";
import Section from "./components/Section";
import JourneyBackdrop from "./components/JourneyBackdrop";
import ScrollProgress from "./components/ScrollProgress";
import { VenomFilter } from "./components/VenomLink";
import { PAGES, useRoute, scrollToHash } from "./lib/router";
import { STOPS as ALL_STOPS, stopByKey } from "./lib/stops";
import "./styles.css";

// Notes only gets a stop once at least one note is published.
const STOPS = ALL_STOPS.filter((s) => s.key !== "notes" || hasNotes);

export const NAV_ITEMS = [
  { to: "/#about", label: "About", page: "home", section: "about" },
  ...STOPS.map((s) => ({ to: `/${s.key}/`, label: s.key === "digipen" ? "DigiPen" : s.place, page: s.key })),
  { to: "#contact", label: "Contact", section: "contact" },
];

// The 3D yard is only downloaded when someone scrolls near it.
const Yard3D = lazy(() => import("./components/Yard3D"));

function LazyYard() {
  const ref = useRef(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className="yard3d card reveal">
      {near ? (
        <Suspense fallback={<div className="yard3d__wait">Loading the yard…</div>}>
          <Yard3D />
        </Suspense>
      ) : (
        <div className="yard3d__wait">Loading the yard…</div>
      )}
    </div>
  );
}

function useActiveSection(page) {
  const [active, setActive] = useState("");

  useEffect(() => {
    setActive("");
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ["about", "contact"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [page]);

  return active;
}

// fades sections in as they scroll into view; runs again for each page
function useReveal(page) {
  useEffect(() => {
    const items = document.querySelectorAll(".reveal:not(.is-visible)");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [page]);
}

function Home() {
  return (
    <>
      <Hero />
      <About />
      <Chapters stops={STOPS} />
      <Skills />
    </>
  );
}

function Stop({ stop, children }) {
  return (
    <>
      <StopHeader stop={stop} index={STOPS.indexOf(stop)} />
      {children}
      <StopNav stops={STOPS} current={stop.key} />
    </>
  );
}

function PageBody({ page }) {
  if (page === "toppan") {
    return (
      <Stop stop={stopByKey.toppan}>
        <Experience company="Toppan Ecquaria" kicker="Role" title="What I'm building now" />
      </Stop>
    );
  }
  if (page === "psa") {
    return (
      <Stop stop={stopByKey.psa}>
        <Experience company="PSA Singapore" kicker="Roles" title="Three roles, one container yard" />
        <Section id="yard" kicker="The yard" title="A container yard, in 3D">
          <p className="section__lead reveal">
            Most of my PSA work was about the yard: where each container sits in these stacks, and which crane moves it next. Drag
            to turn it.
          </p>
          <LazyYard />
        </Section>
      </Stop>
    );
  }
  if (page === "digipen") {
    return (
      <Stop stop={stopByKey.digipen}>
        <Projects />
        <Education />
      </Stop>
    );
  }
  if (page === "notes" && hasNotes) {
    return (
      <Stop stop={stopByKey.notes}>
        <Notes />
      </Stop>
    );
  }
  return <Home />;
}

export default function App() {
  const routed = useRoute();
  const page = routed === "notes" && !hasNotes ? "home" : routed;
  const active = useActiveSection(page);
  useReveal(page);

  useEffect(() => {
    const info = PAGES.find((p) => p.key === page);
    if (info) document.title = info.title;
    const frame = window.requestAnimationFrame(scrollToHash);
    return () => window.cancelAnimationFrame(frame);
  }, [page]);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <VenomFilter />
      <JourneyBackdrop page={page} stops={STOPS} />
      <ScrollProgress />
      <Nav items={NAV_ITEMS} page={page} active={active} />
      <main id="main" key={page} className="page">
        <PageBody page={page} />
        <Contact />
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <span>© {new Date().getFullYear()} Darren Lin</span>
          <span className="footer__note">Built with React · Hosted on GitHub Pages</span>
        </div>
      </footer>
    </>
  );
}
