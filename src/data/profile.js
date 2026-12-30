// All site content lives here, so updating the portfolio means editing this file only.

export const profile = {
  name: "Darren Lin",
  role: "Senior Software Engineer",
  location: "Singapore",
  tagline:
    "I build Java backends and agentic AI platforms that run on Kubernetes, and I keep them running in production.",
  intro:
    "Senior Software Engineer at Toppan Ecquaria, building an enterprise Agentic AI Platform. Before that, three years at PSA Singapore on the systems that plan container moves across global terminal operations.",
  links: {
    linkedin: "https://www.linkedin.com/in/darrenlinby/",
    github: "https://github.com/byzxc",
  },
  // a copy of the résumé with the phone number and personal email taken out
  resume: "/Darren-Lin-Resume.pdf",
};

export const about = [
  "I'm a backend engineer working across design, delivery and production support. Today I work on an Agentic AI Platform that lets people build and orchestrate AI workflows visually, by dragging components onto a canvas. My part spans LangChain-based components, agent orchestration, and the Kubernetes infrastructure that keeps stateful agents and their files alive.",
  "At PSA Singapore I worked on the Spring Boot services and message-driven integrations behind PSA's yard planning systems, which handle more than 500,000 container planning transactions a day. I moved legacy Java EE applications onto OpenShift, set up CI/CD pipelines, and provided 24x7 production support that kept those systems above 99% uptime.",
  "I studied Computer Science in Real-Time Interactive Simulation at SIT-DigiPen, where I was the producer and a programmer on two games built on our own C++ engines, planning the work for teams of 6 and 10.",
];

export const highlights = [
  { value: "500K+", label: "container planning transactions a day on systems I supported" },
  { value: "60%", label: "less deployment time after moving Java EE apps to OpenShift" },
  { value: "24x7", label: "production support for PSA systems used across global terminals" },
];

// Selected work for the home page: the problem, what I did, what came of it.
export const caseStudies = [
  {
    title: "An enterprise agentic AI platform on Kubernetes",
    where: "Toppan Ecquaria",
    period: "2025 to now",
    problem:
      "Open-source visual AI tooling had to become a platform many teams could rely on, with stateful agents and files that survive restarts.",
    did: "Designed the Kubernetes setup with persistent storage for stateful agents and file-based workflows, and integrated LangChain components and external AI services into the low-code platform.",
    result: "A production-ready enterprise platform where users build and orchestrate AI workflows by dragging components onto a canvas.",
    stack: ["Kubernetes", "LangChain", "AI agents", "Persistent storage"],
    page: "/toppan/",
    note: "scaling-langflow-on-kubernetes",
  },
  {
    title: "Moving legacy Java EE onto OpenShift",
    where: "PSA Singapore",
    period: "2023 to 2025",
    problem: "Legacy Java EE applications behind PSA's yard planning systems were slow to deploy and hard to scale.",
    did: "Led the migration of several applications to OpenShift, and standardised CI/CD on Azure DevOps and JFrog Artifactory.",
    result: "Deployment time down by 60%, and fewer production incidents.",
    stack: ["Java EE", "OpenShift", "Azure DevOps", "JFrog Artifactory"],
    page: "/psa/",
  },
  {
    title: "Reinforcement learning for container moves",
    where: "PSA Singapore",
    period: "2022",
    problem: "Every extra container shuffle in the yard costs crane time.",
    did: "Trained PPO policies with Ray RLlib for container shuffling, and benchmarked them against the existing greedy optimisation model.",
    result: "Fewer yard relocation steps than the greedy model in the benchmark.",
    stack: ["Python", "Ray RLlib", "PPO"],
    page: "/psa/",
  },
  {
    title: "Real-time computer vision on a live screen",
    where: "Personal project",
    period: "",
    problem: "Recognise text, objects and motion in a live video feed fast enough for real-time use, on an ordinary Windows PC.",
    did: "Trained a CRNN text recogniser with CTC on synthetic and real samples and fused its reads across frames; ran YOLO detectors exported to ONNX on the GPU with a CPU fallback; and built a multi-hypothesis tracker that keeps identical objects apart when they cross.",
    result: "About 19 ms per detector frame on a mid-range GPU, faster than the original PyTorch model, and a replay test bench that scores every change on recorded sessions.",
    stack: ["Python", "PyTorch", "ONNX Runtime", "OpenCV", "YOLO", "CRNN"],
  },
];

export const experience = [
  {
    company: "Toppan Ecquaria",
    page: "/toppan/",
    roles: [
      {
        title: "Senior Software Engineer",
        period: "Sep 2025 - Present",
        bullets: [
          "Built an Agentic AI Platform where users create and orchestrate AI workflows with drag-and-drop components.",
          "Integrated LangChain-based components and external AI services into an enterprise low-code platform.",
          "Designed Kubernetes infrastructure with persistent storage for stateful AI agents and file-based workflows.",
          "Evolved open-source AI tooling into a production-ready enterprise platform.",
          "Primary technical contact for platform users and stakeholders at the Monetary Authority of Singapore (MAS).",
        ],
        tags: ["LangChain", "Kubernetes", "AI agents", "Low-code"],
      },
    ],
  },
  {
    company: "PSA Singapore",
    page: "/psa/",
    roles: [
      {
        title: "System Analyst",
        period: "Apr 2023 - Sep 2025",
        bullets: [
          "Led migration of legacy Java EE applications to OpenShift, cutting deployment time by 60%.",
          "Developed Spring Boot services for PSA Yard Planning systems used across global terminals.",
          "Supported systems handling 500,000+ container planning transactions daily, with 24x7 support and 99%+ uptime.",
          "Built message-driven integrations and resolved queue backlogs and integration failures.",
          "Standardised CI/CD on Azure DevOps and JFrog Artifactory, reducing production incidents.",
          "Automated operational workflows, saving 120+ engineering hours a year.",
        ],
        tags: ["Java", "Spring Boot", "OpenShift", "Messaging", "Azure DevOps"],
      },
      {
        title: "Robot Process Automation Developer (Intern)",
        period: "Jan 2023 - Apr 2023",
        bullets: [
          "Automated 5+ business workflows with UiPath, C#, VB.NET and Excel VBA, cutting manual processing time by 30-50%.",
          "Turned process owners' requirements into RPA solutions.",
          "Led end-to-end UAT cycles, reaching 100% user sign-off.",
        ],
        tags: ["UiPath", "C#", "VB.NET"],
      },
      {
        title: "Machine Learning (Intern)",
        period: "Sep 2022 - Dec 2022",
        bullets: [
          "Applied reinforcement learning (PPO with Ray RLlib) to container shuffling, reducing yard relocation steps.",
          "Benchmarked the existing greedy optimisation model against RL-based policies.",
        ],
        tags: ["Python", "Ray RLlib", "PPO"],
      },
    ],
  },
];

export const skills = [
  { group: "Languages", items: ["Java (8, 17)", "Python", "C++", "Bash"] },
  { group: "Frameworks", items: ["Spring Boot", "Java EE", "Angular", "React", "LangChain", "LangSmith"] },
  { group: "Messaging & Integration", items: ["IBM MQ", "Solace", "REST APIs"] },
  { group: "Databases", items: ["MySQL", "MongoDB", "SQL Server"] },
  { group: "DevOps & Cloud", items: ["OpenShift", "Docker", "Kubernetes", "Azure DevOps", "JFrog Artifactory"] },
  { group: "Observability & Tools", items: ["Splunk", "Git", "IntelliJ IDEA", "UiPath", "Jira", "ServiceNow"] },
];

// Screenshots from the DigiPen Game Gallery, kept in public/games/ so they
// don't depend on that site.
const gallery = "/games";

export const projects = [
  {
    name: "Traveller",
    kind: "3D simulation game · custom C++ engine",
    role: "Producer",
    team: "Team WDK, 10 people",
    period: "Sep 2021 - Apr 2022",
    summary:
      "You are Cayden, the last engineer aboard The Traveller. With the ship's AI, A.R.I.A., you burn fuel cells to reach the other side of the galaxy while fixing the space disasters thrown at the ship.",
    bullets: [
      "Integrated Win32 into the custom engine for the input system (controller and keyboard), window class and file I/O.",
      "Built serialization for the whole engine with RapidJSON and RTTR, so objects can be created at runtime without recompiling the engine.",
      "Integrated FMOD for 2D and 3D sound with loops, one-shots, fades and per-channel control (mute, volume, pause).",
      "Implemented the editor's Asset Browser, scene fade transitions, the menu UI and gameplay scripting.",
      "Ran project management in HacknPlan and GitHub: task lists with deadlines per teammate, progress tracking, code reviews and pull requests.",
    ],
    tags: ["C++", "Win32", "RapidJSON", "RTTR", "FMOD", "HacknPlan"],
    link: "https://games.digipen.edu/games/traveller",
    images: [
      `${gallery}/12424.jpg`,
      `${gallery}/12427.jpg`,
      `${gallery}/12430.jpg`,
      `${gallery}/12433.jpg`,
    ],
  },
  {
    name: "Isolated",
    kind: "2D isometric point-and-click adventure · custom C++ engine",
    role: "Producer & Programmer",
    team: "Team WDK, 6 people",
    period: "Sep 2020 - Apr 2021",
    summary:
      "A strange text from your missing roommate leaves you alone at the College of Ordinary. Explore the campus and solve the puzzles built into its walls to find out what's really going on.",
    bullets: [
      "Integrated Win32 into the custom engine for the input system, window class and file I/O.",
      "Built serialization for the whole engine with RapidJSON.",
      "Integrated FMOD for 2D sound with loops, one-shots, fades and per-channel control.",
      "Implemented gameplay scripting.",
      "Planned tasks and deadlines for the team, and wrote the Technical Design Document, milestone documents and presentation slides.",
    ],
    tags: ["C++", "Win32", "RapidJSON", "FMOD"],
    link: "https://games.digipen.edu/games/isolated",
    images: [
      `${gallery}/11702.jpg`,
      `${gallery}/11705.jpg`,
      `${gallery}/11708.jpg`,
    ],
  },
];

export const education = [
  {
    school: "SIT-DigiPen Institute of Technology Singapore",
    degree: "BSc Computer Science in Real-Time Interactive Simulation",
    period: "Sep 2019 - Apr 2023",
  },
  {
    school: "Singapore Polytechnic",
    degree: "Diploma in Business Information Technology",
    period: "Jul 2014 - Apr 2019",
  },
];
