import { Reveal } from "@/components/Reveal";
import { Section } from "@/components/Section";
import { skills } from "@/data/content";

export default function Skills() {
  return (
    <Section id="skills" index="04" title="Skills">
      <dl className="border-b">
        {skills.map((row, i) => (
          <Reveal key={row.group} delay={i * 0.05}>
            <div className="grid gap-3 border-t py-6 md:grid-cols-[14rem_1fr] md:items-center">
              <dt className="label">{row.group}</dt>
              <dd className="flex flex-wrap gap-2">
                {row.items.map((item) => (
                  <span
                    key={item}
                    className="cursor-default rounded-full border px-3.5 py-1.5 text-sm transition-colors hover:bg-foreground hover:text-background"
                  >
                    {item}
                  </span>
                ))}
              </dd>
            </div>
          </Reveal>
        ))}
      </dl>
    </Section>
  );
}
