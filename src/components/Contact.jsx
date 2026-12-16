import React from "react";
import Section from "./Section";
import { profile } from "../data/profile";
import VenomLink from "./VenomLink";
import { GitHubIcon, LinkedInIcon } from "./Icons";

export default function Contact() {
  return (
    <Section id="contact" scene="radar" kicker="Contact" title="Let's talk">
      <div className="contact card reveal">
        <p className="contact__text">
          I'm open to conversations about backend systems, AI agent platforms, or a role you think I'd be a good fit for.
          LinkedIn is the quickest way to reach me.
        </p>
        <div className="contact__links">
          <VenomLink className="btn btn--primary" href={profile.links.linkedin} target="_blank" rel="noreferrer">
            <LinkedInIcon />
            Message me on LinkedIn
          </VenomLink>
          <a className="btn btn--ghost" href={profile.links.github} target="_blank" rel="noreferrer">
            <GitHubIcon />
            GitHub
          </a>
        </div>
      </div>
    </Section>
  );
}
