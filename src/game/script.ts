// What each thing in the intro game says. Built from src/data/content.ts so
// the game stays in step with the site; only the connecting lines live here.
import {
  achievements,
  education,
  experience,
  featuredProject,
  profile,
  projects,
  skills,
  stats,
} from "@/data/content";

export type DialogLink = { label: string; href: string };

export type Dialog = {
  title: string;
  pages: string[];
  links?: DialogLink[];
  /** The last dialog: shows the end-of-game choices instead of closing. */
  end?: boolean;
};

// The street runs oldest to newest. experience[] is newest first.
const [internship, freelance] = experience;
const shops = projects.slice(0, 3);

export const shopTitles = shops.map((p) => p.title);

/** Stops on the street that have a "?" block to hit, in level order. */
export const streetStops = [
  "college",
  "tower",
  "school",
  "hospital",
  ...shops.map((_, i) => `shop-${i}`),
];

/** Things to look at in the room. */
export const roomThings = ["laptop", "shelf", "trophy", "ghost", "phone"];

export const firstName = profile.name.split(" ")[0];

/** The number on the billboard next to the phone tower. */
export const billboard = stats[0] ? `${stats[0].value}${stats[0].suffix}` : "";

function stack(items: string[]) {
  return `Stack: ${items.join(", ")}.`;
}

export function getDialog(id: string, touch: boolean): Dialog | null {
  switch (id) {
    case "intro":
      return {
        title: `Hi, I'm ${firstName}`,
        pages: [
          `I'm a ${profile.role.charAt(0).toLowerCase()}${profile.role.slice(1)}. This little street is my career so far, oldest stop first.`,
          touch
            ? "I'll walk by myself. Tap to jump, and jump into the ? blocks to read about each stop."
            : "Walk with ← → (or A / D) and jump with Space. Jump into the ? blocks to read about each stop.",
          "Watch out for bugs. Jump on them to fix them. At the end of the street is my desk.",
        ],
      };

    case "college":
      return {
        title: "College",
        pages: [
          `${education.degree}, ${education.school}.`,
          `Graduated with ${education.detail}.`,
        ],
      };

    case "tower":
      return freelance
        ? {
            title: `${freelance.role} · ${freelance.period}`,
            pages: [freelance.summary, freelance.points[1], stack(freelance.stack)],
            links: freelance.link ? [freelance.link] : undefined,
          }
        : null;

    case "school":
      return internship
        ? {
            title: `${internship.role} · ${internship.company}`,
            pages: [
              `${internship.period}. ${internship.summary}`,
              internship.points[1],
              stack(internship.stack),
            ],
            links: internship.link ? [internship.link] : undefined,
          }
        : null;

    case "hospital":
      return {
        title: `${featuredProject.title} · ${featuredProject.tagline}`,
        pages: [
          featuredProject.description,
          featuredProject.points[1],
          stack(featuredProject.stack),
        ],
        links: [
          { label: "Live demo", href: featuredProject.live },
          { label: "Code", href: featuredProject.code },
        ],
      };

    case "room-intro":
      return {
        title: "My desk",
        pages: [
          touch
            ? "This is where I work. Tap anything with a ! to take a look."
            : "This is where I work. Walk up to anything with a ! and press Space to take a look. You can also click things.",
        ],
      };

    case "laptop":
      return {
        title: "About me",
        pages: [
          "I like owning a product from the first screen to deployment.",
          "Most of my work is TypeScript: React and React Native up front, Node.js with NestJS or Express behind it, PostgreSQL underneath and AWS to run it.",
          "Lately I've been building AI features into real products, like discharge summaries and speech-to-text for a hospital system.",
        ],
      };

    case "shelf":
      return {
        title: "Skills",
        pages: skills.map((s) => `${s.group}: ${s.items.join(", ")}.`),
      };

    case "trophy":
      return {
        title: "Achievements",
        pages: achievements.map((a) => `${a.title}. ${a.detail}.`),
        links: achievements
          .filter((a) => a.href)
          .map((a) => ({ label: a.title, href: a.href as string })),
      };

    case "ghost":
      return {
        title: "Off the clock",
        pages: [
          "Anime fan. This little ghost keeps an eye on the desk while I'm away.",
        ],
      };

    case "phone":
      return {
        title: "Say hi",
        pages: [
          profile.available
            ? "I'm available for freelance work. Have a project in mind? Let's talk."
            : "Have a project in mind? Let's talk.",
          `Email me at ${profile.email}, or find me on GitHub, LinkedIn and X.`,
        ],
        links: [
          { label: "Email", href: `mailto:${profile.email}` },
          { label: "GitHub", href: profile.links.github },
          { label: "LinkedIn", href: profile.links.linkedin },
          { label: "X", href: profile.links.x },
          { label: "Résumé", href: profile.resume },
        ],
      };

    case "door":
      return {
        title: "Thanks for playing",
        pages: [
          "That's the short version of me. The rest of the site has the details: every project, the full stack and how to reach me.",
        ],
        end: true,
      };
  }

  if (id.startsWith("shop-")) {
    const p = shops[Number(id.slice(5))];
    if (!p) return null;
    const links: DialogLink[] = [{ label: "Code", href: p.code }];
    if (p.live) links.unshift({ label: "Live", href: p.live });
    return {
      title: p.title,
      pages: [`${p.description} ${stack(p.stack)}`],
      links,
    };
  }

  return null;
}
