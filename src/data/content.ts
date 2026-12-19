// Single source of truth for everything shown on the site.
// Edit this file to update copy, numbers, experience or projects.

export const profile = {
  name: "Mayank Chandratre",
  initials: "MC",
  role: "Full-stack & React Native developer",
  location: "India · Remote",
  timeZone: "Asia/Kolkata",
  email: "mayankmchandratre@gmail.com",
  resume: "/resume.pdf",
  available: true,
  links: {
    github: "https://github.com/MayankChandratre1",
    linkedin: "https://www.linkedin.com/in/mayankchandratre/",
    x: "https://x.com/chandratrem91",
  },
};

export const stats = [
  { value: 9000, suffix: "+", label: "active users on an Android app I built" },
  { value: 10000, suffix: "+", label: "students served by the school ERP" },
  { value: 12, suffix: "+", label: "schools on one multi-tenant platform" },
  { value: 300, suffix: "+", label: "DSA problems solved" },
];

export type Experience = {
  role: string;
  company: string;
  period: string;
  location: string;
  summary: string;
  points: string[];
  stack: string[];
  link?: { label: string; href: string };
};

export const experience: Experience[] = [
  {
    role: "SDE Intern",
    company: "VX Software Solutions Pvt Ltd",
    period: "Jul 2025 – Jan 2026",
    location: "Remote",
    summary:
      "Multi-tenant school ERP serving 10,000+ students across 12+ schools.",
    points: [
      "Developed and maintained multi-tenant enterprise ERP systems serving 10,000+ students across 12+ schools.",
      "Led React Native development for the student, teacher and driver apps, with real-time tracking and role-based access control.",
      "Designed and built a full-stack productivity and employee management system with activity tracking, attendance and leave modules.",
      "Engineered REST APIs in NestJS and deployed applications on AWS ECS with CI/CD pipelines on GitHub Actions.",
    ],
    stack: ["React Native", "NestJS", "PostgreSQL", "AWS ECS", "GitHub Actions"],
  },
  {
    role: "Freelance App Developer",
    company: "Yash Aradhye",
    period: "Jan 2025 – Jul 2025",
    location: "Remote",
    summary: "React Native Android app with 9,000+ active users.",
    points: [
      "Developed and deployed a full-featured React Native Android application with 9,000+ active users.",
      "Built and scaled backend services with integrations for OneSignal (notifications), BulkSMS (OTP delivery) and Razorpay (payments).",
      "Implemented OTP-based authentication and role-based access control for premium user management.",
      "Optimised API performance and kept the experience reliable through efficient backend design and third-party service integration.",
    ],
    stack: ["React Native", "Node.js", "OneSignal", "Razorpay", "BulkSMS"],
    link: {
      label: "View on Play Store",
      href: "https://play.google.com/store/apps/details?id=com.yashclasses.counselling",
    },
  },
];

export const featuredProject = {
  title: "The HMS",
  tagline: "Multi-service hospital management system",
  description:
    "A multi-tenant hospital platform covering clinical workflows, in-patient care, labs and patient engagement across web and chatbot interfaces.",
  points: [
    "JWT-based role access with hospital-level data isolation, built on React, Node.js (Express), PostgreSQL and Prisma.",
    "AI features: discharge-summary generation and speech-to-text clinical transcription using Google APIs and Gemini.",
    "Asynchronous reminders and campaign processing on Upstash QStash.",
    "Storage abstraction over Vercel Blob and GCP with secure file access and audit logging.",
    "WhatsApp Cloud API and Google Calendar integrations for real-time patient communication.",
  ],
  stack: [
    "React",
    "Node.js",
    "Express",
    "PostgreSQL",
    "Prisma",
    "Gemini",
    "QStash",
    "GCP",
  ],
  live: "https://the-hms-frontend.vercel.app/",
  code: "https://github.com/MayankChandratre1/The_HMS",
};

export type Project = {
  title: string;
  description: string;
  stack: string[];
  code: string;
  live?: string;
  image: string;
};

export const projects: Project[] = [
  {
    title: "Typora",
    description: "Full-stack blogging platform inspired by Medium.",
    stack: ["Next.js", "TypeScript", "PostgreSQL", "Cloudinary"],
    code: "https://github.com/MayankChandratre1/typora",
    live: "https://typora-nine.vercel.app/landingpage",
    image:
      "https://res.cloudinary.com/dvsl1aslo/image/upload/v1734625982/ddra3uaqdmii619eupee.png",
  },
  {
    title: "NoConvo",
    description: "Real-time chat app with a built-in AI conversation partner.",
    stack: ["Next.js", "TypeScript", "Firebase", "Gemini"],
    code: "https://github.com/MayankChandratre1/chat-app-firebase",
    live: "https://chatapp-4db2b.web.app/",
    image:
      "https://res.cloudinary.com/dvsl1aslo/image/upload/v1734626355/xgcvav4jdsqhojsmirwn.png",
  },
  {
    title: "X Bot",
    description: "A bot that writes and posts AI-generated tweets every two hours.",
    stack: ["Node.js", "X API", "Gemini", "QStash"],
    code: "https://github.com/MayankChandratre1/tweeterBot",
    live: "https://x.com/code_D_dragon",
    image:
      "https://res.cloudinary.com/dvsl1aslo/image/upload/v1737462723/ACTION_1_znmubc.png",
  },
];

export const skills = [
  { group: "Languages", items: ["TypeScript", "JavaScript"] },
  {
    group: "Frontend & mobile",
    items: ["React", "React Native", "Next.js", "Tailwind CSS"],
  },
  {
    group: "Backend",
    items: ["Node.js", "NestJS", "Express", "REST APIs", "JWT", "RBAC"],
  },
  { group: "Data", items: ["PostgreSQL", "MongoDB", "Prisma", "Firebase"] },
  {
    group: "Cloud & DevOps",
    items: ["AWS (ECS, RDS)", "GCP", "Docker", "GitHub Actions"],
  },
];

export const education = {
  degree: "B.Tech, Computer Science and Engineering",
  school: "M S Bidve Engineering College, Latur",
  detail: "8.45 / 10 CGPA",
};

export const achievements = [
  { title: "GATE 2026 (CSE)", detail: "Score 532" },
  {
    title: "GDG On-Campus Organizer",
    detail: "Led a team of 8 to host technical events",
  },
  {
    title: "Full-Stack Web Development Bootcamp",
    detail: "Udemy · MERN, REST APIs",
    href: "https://www.udemy.com/certificate/UC-90b400f4-4f07-458c-aa84-e207d33fb82c/",
  },
];
