// The stops on the journey that have their own page, in the order you travel.
// x is where along the journey's world (lib/journey.js) the page sits.
export const STOPS = [
  {
    key: "toppan",
    place: "Toppan Ecquaria",
    when: "2025 to now",
    x: 4.9,
    blurb: "Senior Software Engineer, building an enterprise Agentic AI Platform on Kubernetes.",
  },
  {
    key: "psa",
    place: "PSA Singapore",
    when: "2022 to 2025",
    x: 8.9,
    blurb: "The yard planning systems behind 500,000+ container moves a day, plus a 3D look at the yard.",
  },
  {
    key: "digipen",
    place: "SIT-DigiPen",
    when: "2019 to 2023",
    x: 14.6,
    blurb: "Two games I produced on custom C++ engines, and where I studied.",
  },
  {
    key: "notes",
    place: "Notes",
    when: "",
    x: 11.7,
    blurb: "Things I've written down along the way.",
  },
];

export const stopByKey = Object.fromEntries(STOPS.map((s) => [s.key, s]));
