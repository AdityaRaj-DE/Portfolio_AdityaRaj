import { Profile, Project } from "../lib/content/types";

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
  }
];

