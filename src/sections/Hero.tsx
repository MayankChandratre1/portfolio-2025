import type { MouseEvent } from "react";
import { motion } from "motion/react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { CountUp } from "@/components/CountUp";
import { profile, stats } from "@/data/content";

const ease = [0.21, 0.47, 0.32, 0.98] as const;

export default function Hero() {
  // Move the bright patch of the dot grid to follow the cursor.
  const onMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - rect.top}px`);
  };

  return (
    <section
      id="top"
      onMouseMove={onMouseMove}
      className="relative overflow-hidden pt-14"
    >
      <div aria-hidden className="dot-grid dot-grid-base absolute inset-0" />
      <div aria-hidden className="dot-grid dot-grid-glow absolute inset-0" />

      <div className="relative mx-auto max-w-5xl px-6 pb-16 pt-24 md:pb-24 md:pt-36">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease }}
          className="mb-8 flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <span className="label">{profile.name}</span>
          {profile.available && (
            <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs text-muted-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-foreground opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-foreground" />
              </span>
              Available for freelance work
            </span>
          )}
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.08, ease }}
          className="max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-7xl"
        >
          Full-stack developer building web and mobile products{" "}
          <span className="text-muted-foreground">end to end.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16, ease }}
          className="mt-8 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg"
        >
          I work across React, React Native and Node.js. In the past year I
          shipped an Android app with 9,000+ active users and built parts of a
          school ERP that serves 10,000+ students across 12+ schools.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.24, ease }}
          className="mt-10 flex flex-wrap items-center gap-3"
        >
          <a
            href="#projects"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
          >
            View my work
            <ArrowDown
              className="h-4 w-4 transition-transform group-hover:translate-y-0.5"
              aria-hidden
            />
          </a>
          <a
            href="#contact"
            className="group inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
          >
            Get in touch
            <ArrowUpRight
              className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              aria-hidden
            />
          </a>
        </motion.div>

        <motion.dl
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-20 grid grid-cols-2 gap-x-6 gap-y-10 border-t pt-10 md:mt-28 md:grid-cols-4"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col-reverse gap-2">
              <dt className="max-w-[18ch] text-sm leading-snug text-muted-foreground">
                {stat.label}
              </dt>
              <dd className="text-3xl font-semibold tracking-tight md:text-4xl">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </dd>
            </div>
          ))}
        </motion.dl>
      </div>
    </section>
  );
}
