import React, { useEffect, useState } from "react";
import Nav from "./components/Nav";
import Hero from "./components/Hero";
import About from "./components/About";
import Experience from "./components/Experience";
import Skills from "./components/Skills";
import Projects from "./components/Projects";
import Notes, { hasNotes } from "./components/Notes";
import Education from "./components/Education";
import Contact from "./components/Contact";
import Aurora from "./components/Aurora";
import PageBackdrop from "./components/PageBackdrop";
import ScrollProgress from "./components/ScrollProgress";
import { VenomFilter } from "./components/VenomLink";
import "./styles.css";

export const SECTIONS = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  // Notes only shows once at least one note is published.
  ...(hasNotes ? [{ id: "notes", label: "Notes" }] : []),
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
];

function useActiveSection(ids) {
  const [active, setActive] = useState("");

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [ids]);

  return active;
}

function useReveal() {
  useEffect(() => {
    const items = document.querySelectorAll(".reveal");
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
  }, []);
}

const SECTION_IDS = SECTIONS.map((s) => s.id);

export default function App() {
  const active = useActiveSection(SECTION_IDS);
  useReveal();

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <VenomFilter />
      <Aurora />
      <PageBackdrop />
      <ScrollProgress />
      <Nav sections={SECTIONS} active={active} />
      <main id="main">
        <Hero />
        <About />
        <Experience />
        <Skills />
        <Projects />
        <Notes />
        <Education />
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
