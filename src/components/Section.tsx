import type { ReactNode } from "react";
import { Reveal } from "./Reveal";

type Props = {
  id: string;
  index: string;
  title: string;
  children: ReactNode;
};

// Shared section shell: numbered label, title and a hairline rule.
export function Section({ id, index, title, children }: Props) {
  return (
    <section id={id} className="scroll-mt-20 border-t py-20 md:py-28">
      <div className="mx-auto max-w-5xl px-6">
        <Reveal>
          <div className="mb-12 flex items-baseline gap-4 md:mb-16">
            <span className="label">{index}</span>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {title}
            </h2>
          </div>
        </Reveal>
        {children}
      </div>
    </section>
  );
}
