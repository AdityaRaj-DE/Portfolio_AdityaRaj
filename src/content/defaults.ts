import { Profile, Project, Experience } from "../lib/content/types";

export const defaultProfile: Profile = {
  name: "Aditya Raj",
  role: "FullStack Developer",
  headline: "A B.Tech Computer Science student passionate about building web applications",
  bio: "\"A B.Tech Computer Science student passionate about building web applications, solving real-world problems with code, and learning every day. I specialize in web development, databases, and creating meaningful digital experiences.\"",
  email: "adityarajk2002@gmail.com",
  socials: [
    { platform: "LinkedIn", url: "https://www.linkedin.com/in/aditya-raj-a030a0265/", icon: "linkedin" },
    { platform: "GitHub", url: "https://github.com/AdityaRaj-DE", icon: "github" },
  ],
  skills: ["React", "TypeScript", "JavaScript", "Tailwind CSS", "Next.js", "Vite", "GSAP", "Framer Motion", "Figma", "SQL"],
};

export const defaultProjects: Project[] = [
  {
    id: "p1",
    slug: "air-quality-statistic",
    title: "Air Quality Statistic",
    summary: "This project shows the Air Quality using a SQL database",
    description: "An interactive dashboard for visualizing air quality statistics retrieved from a SQL database. Designed to highlight database management and data visualization skills.",
    technologies: ["SQL", "React", "TypeScript"],
    featured: true,
    coverImage: "/images/P1.png",
    repositoryUrl: "https://github.com/AdityaRaj-DE/Air-Quality-Statistic-Management-SQL-Project",
  },
  {
    id: "p2",
    slug: "ai-based-chatting-app",
    title: "AI Based chatting app",
    summary: "Collaboration chatting application with AI integration",
    description: "A real-time collaborative chatting application that integrates AI capabilities to assist users during conversations. Built for scalable communication.",
    technologies: ["React", "Node.js", "AI", "Sockets"],
    featured: true,
    coverImage: "/images/P2.png",
    repositoryUrl: "https://github.com/AdityaRaj-DE/Moon-Ai-Based-chatting-application",
  },
  {
    id: "p3",
    slug: "notes-app",
    title: "Notes App",
    summary: "Notes app to create, edit and delete notes",
    description: "A full-featured notes application that allows users to create, read, update, and delete personal notes. Features a clean, intuitive UI.",
    technologies: ["React", "Tailwind CSS", "Local Storage"],
    featured: false,
    coverImage: "/images/P3.png",
    repositoryUrl: "https://github.com/AdityaRaj-DE/Notes",
  },
  {
    id: "p4",
    slug: "numbly-game",
    title: "Numbly Game",
    summary: "It is a Number guessing game just like Wordle",
    description: "A fun and interactive number guessing game inspired by Wordle. Players have limited attempts to guess a hidden number with visual feedback.",
    technologies: ["React", "TypeScript", "Tailwind CSS"],
    featured: false,
    coverImage: "/images/P4.png",
    repositoryUrl: "https://github.com/AdityaRaj-DE/Numbly_A_Number_Game",
  },
  {
    id: "p5",
    slug: "geoniti",
    title: "GeoNiti",
    summary: "Geospatial data platform and analytics tool",
    description: "Developed a comprehensive geospatial data platform that scaled to handle 10,000+ data points. Reduced latency by 20% in map rendering and improved data accuracy.",
    technologies: ["React", "Node.js", "PostgreSQL", "GIS"],
    featured: true,
    coverImage: "/images/P1.png",
  },
  {
    id: "p6",
    slug: "dotup",
    title: "DotUp",
    summary: "Startup landing page and dashboard generator",
    description: "Created a platform for startups to generate optimized landing pages. Supported 100+ concurrent users with an average load time under 1.5 seconds.",
    technologies: ["Next.js", "Tailwind CSS", "TypeScript"],
    featured: false,
    coverImage: "/images/P2.png",
  },
  {
    id: "p7",
    slug: "pragati",
    title: "Pragati",
    summary: "Workflow automation and productivity tool",
    description: "An internal productivity tool for task management that increased team output by 15% through streamlined workflows.",
    technologies: ["React", "Express", "MongoDB"],
    featured: false,
    coverImage: "/images/P3.png",
  },
  {
    id: "p8",
    slug: "dupcheck",
    title: "DupCheck",
    summary: "Document duplication detection engine",
    description: "Implemented a fast duplicate detection engine for text documents using advanced algorithms, processing over 500 documents per minute.",
    technologies: ["Python", "React", "FastAPI"],
    featured: false,
    coverImage: "/images/P4.png",
  }
];

export const defaultExperience: Experience[] = [
  {
    id: "e1",
    role: "Full Stack Developer Intern",
    company: "Tech Solutions Inc.",
    startDate: "2023-06",
    endDate: "2023-12",
    description: "Developed and maintained web applications using React and Node.js. Improved API response times by 30% and implemented new features for client dashboards.",
    technologies: ["React", "Node.js", "TypeScript", "SQL"]
  },
  {
    id: "e2",
    role: "Freelance Web Developer",
    company: "Self-Employed",
    startDate: "2022-01",
    description: "Built custom websites and web applications for small businesses. Focused on responsive design, SEO optimization, and performance.",
    technologies: ["HTML", "CSS", "JavaScript", "React"]
  }
];

