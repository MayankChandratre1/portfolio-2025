import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Plus } from "lucide-react";
import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { experience } from "@/data/content";

export default function Experience() {
  // The most recent role starts expanded.
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <Section id="experience" index="02" title="Experience">
      <ul className="border-b">
        {experience.map((job, i) => {
          const isOpen = openIndex === i;
          const panelId = `experience-panel-${i}`;
          return (
            <li key={job.company} className="border-t">
              <Reveal delay={i * 0.08}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="group grid w-full grid-cols-[1fr_auto] items-start gap-x-6 gap-y-1 py-7 text-left md:grid-cols-[13rem_1fr_auto]"
                  >
                    <span className="label col-span-2 whitespace-nowrap pt-1.5 md:col-span-1">
                      {job.period}
                    </span>
                    <span>
                      <span className="block text-xl font-medium tracking-tight md:text-2xl">
                        {job.role}
                      </span>
                      <span className="mt-1 block text-muted-foreground">
                        {job.company} · {job.location}
                      </span>
                      <span className="mt-3 block text-sm text-muted-foreground">
                        {job.summary}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="grid h-9 w-9 place-items-center rounded-full border text-muted-foreground transition-colors group-hover:bg-foreground group-hover:text-background"
                    >
                      <Plus
                        className={`h-4 w-4 transition-transform duration-300 ${
                          isOpen ? "rotate-45" : ""
                        }`}
                      />
                    </span>
                  </button>
                </h3>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.35, ease: [0.21, 0.47, 0.32, 0.98] }}
                      className="overflow-hidden"
                    >
                      <div className="pb-8 md:pl-[14.5rem] md:pr-16">
                        <ul className="space-y-3">
                          {job.points.map((point) => (
                            <li
                              key={point}
                              className="relative pl-5 leading-relaxed text-muted-foreground before:absolute before:left-0 before:top-[0.7em] before:h-px before:w-2.5 before:bg-muted-foreground"
                            >
                              {point}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-6 flex flex-wrap items-center gap-2">
                          {job.stack.map((tech) => (
                            <span key={tech} className="tag">
                              {tech}
                            </span>
                          ))}
                        </div>
                        {job.link && (
                          <a
                            href={job.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link mt-6 text-sm"
                          >
                            {job.link.label}
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                          </a>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Reveal>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
