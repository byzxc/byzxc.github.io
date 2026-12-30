import React from "react";
import Section from "./Section";
import Glimpse from "./Glimpse";
import { experience, education } from "../data/profile";
import { stopByKey } from "../lib/stops";
import { Link } from "../lib/router";
import { ArrowRightIcon } from "./Icons";

// Every role on one page, newest first, with two or three lines each and a
// link to the place's own page in the journey.
export default function Career() {
  const items = experience.map((job) => ({ ...job, stop: stopByKey[job.page.replace(/\//g, "")] }));
  return (
    <Section id="experience" kicker="Experience" title="Where I've worked">
      <ol className="career">
        {items.map((job) => (
          <li key={job.company} className="career__item card reveal">
            {job.stop && <Glimpse x={job.stop.x} className="career__glimpse" />}
            <div className="career__body">
              <h3 className="career__company">{job.company}</h3>
              {job.roles.map((role, i) => (
                <div className="career__role" key={role.title}>
                  <p className="career__head">
                    <span className="career__title">{role.title}</span>
                    <span className="career__period mono">{role.period}</span>
                  </p>
                  {i === 0 && (
                    <ul className="role__bullets">
                      {role.bullets.slice(0, 3).map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
              <Link to={job.page} className="career__more">
                More about {job.company.split(" ")[0]} <ArrowRightIcon />
              </Link>
            </div>
          </li>
        ))}
        <li className="career__item card reveal">
          <Glimpse x={stopByKey.digipen.x} className="career__glimpse" />
          <div className="career__body">
            <h3 className="career__company">Education</h3>
            {education.map((e) => (
              <div className="career__role" key={e.school}>
                <p className="career__head">
                  <span className="career__title">{e.school}</span>
                  <span className="career__period mono">{e.period}</span>
                </p>
                <p className="career__degree">{e.degree}</p>
              </div>
            ))}
            <Link to="/digipen/" className="career__more">
              The games I produced at DigiPen <ArrowRightIcon />
            </Link>
          </div>
        </li>
      </ol>
    </Section>
  );
}
