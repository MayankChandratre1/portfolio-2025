import { MotionConfig } from "motion/react";
import { profile } from "@/data/content";
import { useTheme } from "@/hooks/useTheme";
import Navigation from "@/sections/Navigation";
import Hero from "@/sections/Hero";
import About from "@/sections/About";
import Experience from "@/sections/Experience";
import Projects from "@/sections/Projects";
import Skills from "@/sections/Skills";
import Contact from "@/sections/Contact";

function App() {
  const { theme, toggle } = useTheme();

  return (
    // reducedMotion="user" turns off transforms for visitors who ask for less motion.
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-foreground focus:px-3 focus:py-2 focus:text-sm focus:text-background"
        >
          Skip to content
        </a>
        <Navigation theme={theme} onToggleTheme={toggle} />
        <main id="main">
          <Hero />
          <About />
          <Experience />
          <Projects />
          <Skills />
          <Contact />
        </main>
        <footer className="border-t">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-6 py-6 text-sm text-muted-foreground">
            <span>
              © {new Date().getFullYear()} {profile.name}
            </span>
            <a href="#top" className="link text-muted-foreground">
              Back to top
            </a>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}

export default App;
