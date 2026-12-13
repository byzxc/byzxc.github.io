// All site content lives here, so updating the portfolio means editing this file only.

export const profile = {
  name: "Darren Lin",
  role: "Senior Software Engineer",
  location: "Singapore",
  tagline:
    "I build Java backends and agentic AI platforms that run on Kubernetes, and I keep them running in production.",
  intro:
    "Senior Software Engineer at Toppan Ecquaria, building an enterprise Agentic AI Platform. Before that, three years at PSA Singapore on the systems that plan container moves across global terminal operations.",
  email: "darrenlinby@hotmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/darrenlinby/",
    github: "https://github.com/byzxc",
  },
};

export const about = [
  "I'm a backend engineer working across design, delivery and production support. Today I work on an Agentic AI Platform that lets people build and orchestrate AI workflows visually, by dragging components onto a canvas. My part spans LangChain-based components, agent orchestration, and the Kubernetes infrastructure that keeps stateful agents and their files alive.",
  "At PSA Singapore I worked on the Spring Boot services and message-driven integrations behind PSA's yard planning systems, which handle more than 500,000 container planning transactions a day. I moved legacy Java EE applications onto OpenShift, set up CI/CD pipelines, and provided 24x7 production support that kept those systems above 99% uptime.",
  "I studied Computer Science in Real-Time Interactive Simulation at SIT-DigiPen, where I was the producer and a programmer on two games built on our own C++ engines, planning the work for teams of 6 and 10.",
];

export const highlights = [
  { value: "500K+", label: "container planning transactions a day on systems I supported" },
  { value: "60%", label: "less deployment time after moving Java EE apps to OpenShift" },
  { value: "99%+", label: "uptime kept on globally used PSA systems" },
  { value: "120+", label: "engineering hours saved a year through automation" },
];

export const experience = [
  {
    company: "Toppan Ecquaria",
    roles: [
      {
        title: "Senior Software Engineer",
        period: "Sep 2025 - Present",
        bullets: [
          "Built an Agentic AI Platform that lets users visually create and orchestrate AI workflows through drag-and-drop components.",
          "Integrated LangChain-based AI components, external AI services and workflow tooling into an enterprise low-code platform.",
          "Developed scalable AI agent orchestration supporting configurable agent execution and automation workflows.",
          "Designed Kubernetes-based infrastructure with persistent storage for stateful AI agents and file-based workflows.",
          "Evolved open-source AI tooling into a production-ready enterprise platform.",
          "Led implementation of new platform features, bug fixes and technical enhancements.",
          "Served as the primary technical point of contact for MAS stakeholders and platform users, troubleshooting complex issues and delivering enhancements from business requirements.",
        ],
        tags: ["LangChain", "Kubernetes", "AI agents", "Low-code"],
      },
    ],
  },
  {
    company: "PSA Singapore",
    roles: [
      {
        title: "System Analyst",
        period: "Apr 2023 - Sep 2025",
        bullets: [
          "Led migration of multiple legacy Java EE applications to OpenShift, reducing deployment time by 60% and improving scalability.",
          "Developed Spring Boot backend services supporting PSA Yard Planning systems used across global terminal operations.",
          "Supported business-critical systems handling 500,000+ container planning transactions daily.",
          "Built and supported message-driven integrations between upstream and downstream systems across PSA operational platforms.",
          "Reduced production incidents by standardising CI/CD pipelines on Azure DevOps and JFrog Artifactory.",
          "Supported distributed container planning and routing systems, coordinating container placement, crane movement, truck routing and vessel operations.",
          "Optimised performance through SQL query tuning, batching, caching and message-processing improvements.",
          "Automated operational workflows, saving 120+ engineering hours annually.",
          "Provided 24x7 production support for globally used PSA systems, maintaining 99%+ uptime.",
          "Performed root cause analysis across applications, databases, queues and integrations to resolve critical incidents within SLA.",
          "Supported queue-based architectures and high-volume message processing, resolving backlogs, downstream bottlenecks and integration failures.",
        ],
        tags: ["Java", "Spring Boot", "OpenShift", "Messaging", "Azure DevOps"],
      },
      {
        title: "Robot Process Automation Developer (Intern)",
        period: "Jan 2023 - Apr 2023",
        bullets: [
          "Automated 5+ business workflows using UiPath with C#, VB.NET and Excel VBA, cutting manual processing time by 30-50% across multiple teams.",
          "Partnered with process owners to turn business requirements into scalable RPA solutions.",
          "Led end-to-end UAT cycles, achieving 100% user sign-off before production deployment.",
          "Refined automation pipelines from stakeholder feedback, improving reliability and minimising post-deployment incidents.",
        ],
        tags: ["UiPath", "C#", "VB.NET"],
      },
      {
        title: "Machine Learning (Intern)",
        period: "Sep 2022 - Dec 2022",
        bullets: [
          "Implemented reinforcement learning (PPO) with Ray RLlib to optimise container shuffling, reducing yard relocation steps.",
          "Benchmarked the existing greedy optimisation model against RL-based policies, finding more efficient container arrangements under dynamic constraints.",
        ],
        tags: ["Python", "Ray RLlib", "PPO"],
      },
    ],
  },
];

export const skills = [
  { group: "Languages", items: ["Java (8, 17)", "Python", "C++", "Bash"] },
  { group: "Frameworks", items: ["Spring Boot", "Java EE", "Angular", "React", "LangChain", "LangSmith"] },
  { group: "Messaging & Integration", items: ["RabbitMQ", "Solace", "REST APIs"] },
  { group: "Databases", items: ["MySQL", "MongoDB", "SQL Server"] },
  { group: "DevOps & Cloud", items: ["OpenShift", "Docker", "Kubernetes", "Azure DevOps", "JFrog Artifactory"] },
  { group: "Observability & Tools", items: ["Splunk", "Git", "IntelliJ IDEA", "UiPath", "Jira", "ServiceNow"] },
];

// Screenshots are served by the DigiPen Game Gallery.
const gallery = "https://games.digipen.edu/system/photos";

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
      `${gallery}/12424/original/Traveller_Game2.png`,
      `${gallery}/12427/original/Traveller_Game4.png`,
      `${gallery}/12430/original/Traveller_Game9.png`,
      `${gallery}/12433/original/Traveller_Game10.png`,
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
      `${gallery}/11702/original/Screenshot1.png`,
      `${gallery}/11705/original/Screenshot2.png`,
      `${gallery}/11708/original/Screenshot3.png`,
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
