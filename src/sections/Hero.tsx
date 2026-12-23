import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, Gamepad2, Play, X } from "lucide-react";
import { CountUp } from "@/components/CountUp";
import { profile, stats } from "@/data/content";
import { Game, type Scene } from "@/game/engine";
import { GameDialog, type DialogHandle } from "@/game/GameDialog";
import { getDialog, type Dialog } from "@/game/script";

const ease = [0.21, 0.47, 0.32, 0.98] as const;

// Keys the game takes over while it is being played.
const GAME_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyA",
  "KeyD",
  "KeyW",
  "KeyS",
  "KeyE",
  "Space",
  "Enter",
]);

type Mode = "idle" | "playing" | "paused";

const pixelBox =
  "border-2 border-foreground bg-background font-mono shadow-[4px_4px_0_0_hsl(var(--foreground))]";
const pixelButton =
  "inline-flex items-center gap-1.5 border-2 border-foreground px-3 py-1.5 font-mono text-xs font-medium transition-colors";

export default function Hero() {
  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const dialogRef = useRef<DialogHandle>(null);
  const modeRef = useRef<Mode>("idle");

  const [mode, setMode] = useState<Mode>("idle");
  const [dialog, setDialog] = useState<{ key: number; data: Dialog } | null>(null);
  const [scene, setScene] = useState<Scene>("street");
  const [started, setStarted] = useState(false);
  const [env] = useState(() => ({
    touch: window.matchMedia("(pointer: coarse)").matches,
    reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  // Create the game once and keep it sized, and paused while out of view.
  useEffect(() => {
    const canvas = canvasRef.current;
    const screen = screenRef.current;
    if (!canvas || !screen) return;

    let key = 0;
    const game = new Game(canvas, {
      ...env,
      onInteract: (id) => {
        const data = getDialog(id, env.touch);
        if (data) setDialog({ key: ++key, data });
        else game.unfreeze();
      },
      onScene: setScene,
    });
    gameRef.current = game;

    const pause = () => {
      if (modeRef.current !== "playing") return;
      game.stop();
      setMode("paused");
    };

    const resize = new ResizeObserver(([entry]) => {
      game.resize(entry.contentRect.width, entry.contentRect.height);
    });
    resize.observe(screen);

    // Scrolling the game half out of view pauses it; off screen it stops drawing.
    const view = new IntersectionObserver(
      ([entry]) => {
        game.setVisible(entry.isIntersecting);
        if (entry.intersectionRatio < 0.5) pause();
      },
      { threshold: [0, 0.5] }
    );
    view.observe(screen);

    const onVisibility = () => {
      if (document.hidden) pause();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      resize.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      game.destroy();
      gameRef.current = null;
    };
  }, [env]);

  const focusScreen = () => screenRef.current?.focus({ preventScroll: true });

  const play = useCallback(() => {
    const game = gameRef.current;
    if (!game) return;
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: env.reducedMotion ? "auto" : "smooth" });
    }
    modeRef.current = "playing";
    setMode("playing");
    setStarted(true);
    game.play();
    focusScreen();
  }, [env.reducedMotion]);

  const closeDialog = useCallback(() => {
    setDialog(null);
    gameRef.current?.unfreeze();
    focusScreen();
  }, []);

  const exit = useCallback(() => {
    setDialog(null);
    gameRef.current?.unfreeze();
    gameRef.current?.stop();
    modeRef.current = "idle";
    setMode("idle");
  }, []);

  const readSite = useCallback(() => {
    exit();
    document
      .getElementById("about")
      ?.scrollIntoView({ behavior: env.reducedMotion ? "auto" : "smooth" });
  }, [exit, env.reducedMotion]);

  const replay = useCallback(() => {
    gameRef.current?.reset();
    closeDialog();
  }, [closeDialog]);

  // Keyboard: Space or Enter starts the game from the top of the page. While
  // playing, the game keys stop scrolling the page; everything else still works.
  useEffect(() => {
    const heroInView = () => {
      const rect = screenRef.current?.getBoundingClientRect();
      return !!rect && rect.top > -rect.height * 0.4 && rect.top < window.innerHeight * 0.5;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const onControl = !!target?.closest("a, button");
      const game = gameRef.current;
      if (!game) return;

      if (mode !== "playing") {
        if ((e.code === "Space" || e.code === "Enter") && !onControl && heroInView()) {
          e.preventDefault();
          play();
        }
        return;
      }

      if (e.code === "Escape") {
        e.preventDefault();
        if (dialog) closeDialog();
        else exit();
        return;
      }
      // Let a focused link or button do its own thing.
      if (onControl && (e.code === "Enter" || e.code === "Space")) return;

      if (dialog) {
        if (e.code === "Space" || e.code === "Enter" || e.code === "KeyE") {
          e.preventDefault();
          if (!e.repeat) dialogRef.current?.advance();
        }
        return;
      }
      if (GAME_KEYS.has(e.code)) {
        e.preventDefault();
        if (!e.repeat) game.keyDown(e.code);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => gameRef.current?.keyUp(e.code);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [mode, dialog, play, exit, closeDialog]);

  const onPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (mode !== "playing") return;
    if (dialog) {
      dialogRef.current?.advance();
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    gameRef.current?.pointer(e.clientX - rect.left, e.clientY - rect.top);
    focusScreen();
  };

  return (
    <section id="top" className="relative pt-14">
      <div
        ref={screenRef}
        tabIndex={-1}
        role="region"
        aria-label="A short game that introduces me"
        className="relative h-[calc(100svh-3.5rem)] min-h-[32rem] overflow-hidden outline-none"
      >
        <canvas
          ref={canvasRef}
          aria-hidden
          onPointerDown={onPointerDown}
          className={`absolute left-0 top-0 touch-manipulation transition-opacity duration-500 ${
            mode === "idle" ? "opacity-60" : "opacity-100"
          } ${mode === "playing" && scene === "room" ? "cursor-pointer" : ""}`}
        />

        <AnimatePresence>
          {mode === "idle" && (
            <motion.div
              key="intro"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.25 } }}
              className="absolute inset-0 z-10"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background from-25% via-background/70 via-50% to-transparent to-75%"
              />
              <div className="relative mx-auto max-w-5xl px-6 pt-12 md:pt-16">
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease }}
                  className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2"
                >
                  <span className="label">{profile.name}</span>
                  {profile.available && (
                    <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs text-muted-foreground">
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
                  className="max-w-4xl text-balance text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl"
                >
                  Full-stack developer building web and mobile products{" "}
                  <span className="text-muted-foreground">end to end.</span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.16, ease }}
                  className="mt-6 max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-lg"
                >
                  I work across React, React Native and Node.js. In the past
                  year I shipped an Android app with 9,000+ active users and
                  built parts of a school ERP that serves 10,000+ students
                  across 12+ schools.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.24, ease }}
                  className="mt-8 flex flex-wrap items-center gap-3"
                >
                  <button
                    type="button"
                    onClick={play}
                    className="group inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-85"
                  >
                    <Gamepad2 className="h-4 w-4" aria-hidden />
                    {started ? "Resume the game" : "Play the intro"}
                  </button>
                  <a
                    href="#about"
                    className="group inline-flex items-center gap-2 rounded-full border bg-background px-5 py-2.5 text-sm font-medium transition-colors hover:bg-foreground hover:text-background"
                  >
                    Scroll to read
                    <ArrowDown
                      className="h-4 w-4 transition-transform group-hover:translate-y-0.5"
                      aria-hidden
                    />
                  </a>
                </motion.div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="mt-5"
                >
                  {/* Solid background so it stays readable over the game scene. */}
                  <span className="inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-full border bg-background px-3 py-1.5 font-mono text-xs text-muted-foreground">
                    {env.touch ? (
                      "Don't feel like reading? It's a one-minute game."
                    ) : (
                      <>
                        Don't feel like reading? Press
                        <kbd className="rounded border px-1.5 py-0.5 text-foreground">Space</kbd>
                        for a one-minute game.
                      </>
                    )}
                  </span>
                </motion.p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {mode !== "idle" && (
          <button
            type="button"
            onClick={exit}
            className={`${pixelButton} absolute right-4 top-4 z-30 bg-background hover:bg-foreground hover:text-background`}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Exit
            {!env.touch && <span className="text-muted-foreground">Esc</span>}
          </button>
        )}

        {dialog && mode !== "idle" && (
          <GameDialog
            key={dialog.key}
            ref={dialogRef}
            dialog={dialog.data}
            touch={env.touch}
            reducedMotion={env.reducedMotion}
            position={scene === "room" ? "bottom" : "top"}
            onClose={closeDialog}
            onRead={readSite}
            onReplay={replay}
          />
        )}

        {mode === "paused" && (
          <div className="absolute inset-0 z-40 grid place-items-center bg-background/70">
            <div className={`${pixelBox} p-6 text-center`}>
              <p className="text-xs font-medium uppercase tracking-[0.18em]">Paused</p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={play}
                  className={`${pixelButton} bg-foreground text-background hover:opacity-85`}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={exit}
                  className={`${pixelButton} hover:bg-foreground hover:text-background`}
                >
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="border-t">
        <motion.dl
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mx-auto grid max-w-5xl grid-cols-2 gap-x-6 gap-y-10 px-6 py-12 md:grid-cols-4"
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
