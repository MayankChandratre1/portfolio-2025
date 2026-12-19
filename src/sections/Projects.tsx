import { ArrowUpRight, Github } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { featuredProject, profile, projects } from "@/data/content";

export default function Projects() {
  return (
    <Section id="projects" index="03" title="Projects">
      {/* Featured project */}
      <Reveal>
        <article className="group rounded-lg border bg-card p-6 transition-colors hover:border-foreground/40 md:p-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="label">Featured · Live</span>
            <div className="flex items-center gap-5 text-sm">
              <a
                href={featuredProject.code}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                <Github className="h-4 w-4" aria-hidden />
                Code
              </a>
              <a
                href={featuredProject.live}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                Live site
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </a>
            </div>
          </div>

          <div className="mt-8 grid gap-10 md:grid-cols-5 md:gap-12">
            <div className="md:col-span-2">
              <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">
                {featuredProject.title}
              </h3>
              <p className="mt-2 text-muted-foreground">
                {featuredProject.tagline}
              </p>
              <p className="mt-6 text-pretty leading-relaxed">
                {featuredProject.description}
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                {featuredProject.stack.map((tech) => (
                  <span key={tech} className="tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <ol className="md:col-span-3">
              {featuredProject.points.map((point, i) => (
                <li
                  key={point}
                  className="grid grid-cols-[2.25rem_1fr] border-t py-4 first:border-t-0 first:pt-0 md:first:border-t md:first:pt-4"
                >
                  <span className="pt-0.5 font-mono text-xs text-muted-foreground">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="leading-relaxed text-muted-foreground">
                    {point}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </article>
      </Reveal>

      {/* Other projects */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {projects.map((project, i) => (
          <Reveal key={project.title} delay={i * 0.08}>
            <article className="group flex h-full flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-foreground/40">
              <a
                href={project.live ?? project.code}
                target="_blank"
                rel="noopener noreferrer"
                className="block aspect-[16/10] overflow-hidden border-b bg-muted"
                tabIndex={-1}
                aria-hidden
              >
                <img
                  src={project.image}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover object-top grayscale transition duration-500 group-hover:scale-[1.03] group-hover:grayscale-0"
                />
              </a>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="text-lg font-medium tracking-tight">
                  <a
                    href={project.live ?? project.code}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5"
                  >
                    {project.title}
                    <ArrowUpRight
                      className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground"
                      aria-hidden
                    />
                  </a>
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {project.description}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.stack.map((tech) => (
                    <span key={tech} className="tag">
                      {tech}
                    </span>
                  ))}
                </div>
                <a
                  href={project.code}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link mt-5 self-start text-sm"
                >
                  <Github className="h-4 w-4" aria-hidden />
                  Source code
                </a>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal className="mt-10">
        <a
          href={profile.links.github}
          target="_blank"
          rel="noopener noreferrer"
          className="link text-sm"
        >
          More on GitHub
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </a>
      </Reveal>
    </Section>
  );
}
