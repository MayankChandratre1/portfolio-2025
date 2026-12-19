import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { achievements, education } from "@/data/content";

export default function About() {
  return (
    <Section id="about" index="01" title="About">
      <div className="grid gap-12 md:grid-cols-5 md:gap-16">
        <Reveal className="space-y-5 text-pretty text-lg leading-relaxed md:col-span-3">
          <p>
            I'm a computer science graduate who likes owning a product from the
            first screen to deployment.
          </p>
          <p className="text-muted-foreground">
            Most of my work is in TypeScript: React and React Native on the
            front, Node.js with NestJS or Express behind it, PostgreSQL
            underneath, and AWS to run it. I care about the unglamorous parts
            that make software dependable, such as access control, data
            isolation between tenants, and deployment pipelines.
          </p>
          <p className="text-muted-foreground">
            Lately I've been building AI features into real products, including
            discharge-summary generation and speech-to-text transcription for
            a hospital system.
          </p>

          {/* Personal touch: grayscale until hovered, like the project cards. */}
          <div className="group flex items-center gap-5 pt-4">
            <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border transition-transform duration-500 group-hover:-rotate-3 group-hover:scale-105">
              <img
                src="/gengar.jpg"
                alt="Illustration of a grinning purple ghost character"
                loading="lazy"
                width={96}
                height={96}
                className="h-full w-full object-cover grayscale transition duration-500 group-hover:grayscale-0"
              />
            </div>
            <div>
              <p className="label">Off the clock</p>
              <p className="mt-2 text-base text-muted-foreground">
                Anime fan. This one keeps an eye on the site while I'm away.
              </p>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="md:col-span-2">
          <p className="label mb-4">Education</p>
          <div className="border-t py-4">
            <p className="font-medium">{education.degree}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {education.school}
            </p>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              {education.detail}
            </p>
          </div>

          <p className="label mb-4 mt-8">Achievements</p>
          <ul>
            {achievements.map((item) => (
              <li key={item.title} className="border-t py-4">
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="link font-medium"
                  >
                    {item.title}
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  </a>
                ) : (
                  <p className="font-medium">{item.title}</p>
                )}
                <p className="mt-1 text-sm text-muted-foreground">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </Section>
  );
}
