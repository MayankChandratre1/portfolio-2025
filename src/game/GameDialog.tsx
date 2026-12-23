import { forwardRef, useCallback, useEffect, useImperativeHandle, useState } from "react";
import { ArrowDown, ArrowUpRight, RotateCcw } from "lucide-react";
import type { Dialog } from "./script";

export type DialogHandle = { advance: () => void };

type Props = {
  dialog: Dialog;
  touch: boolean;
  reducedMotion: boolean;
  position: "top" | "bottom";
  onClose: () => void;
  onRead: () => void;
  onReplay: () => void;
};

// A retro text box over the game. Text types out; Space, Enter or a tap first
// finishes the line, then turns the page, then closes the box.
export const GameDialog = forwardRef<DialogHandle, Props>(function GameDialog(
  { dialog, touch, reducedMotion, position, onClose, onRead, onReplay },
  ref
) {
  const [page, setPage] = useState(0);
  const text = dialog.pages[page] ?? "";
  const [shown, setShown] = useState(reducedMotion ? text.length : 0);
  const done = shown >= text.length;
  const last = page >= dialog.pages.length - 1;

  useEffect(() => {
    if (reducedMotion) {
      setShown(text.length);
      return;
    }
    setShown(0);
    const id = window.setInterval(() => {
      setShown((s) => {
        if (s >= text.length) window.clearInterval(id);
        return Math.min(text.length, s + 2);
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [text, reducedMotion]);

  const advance = useCallback(() => {
    if (!done) setShown(text.length);
    else if (!last) setPage((p) => p + 1);
    else if (!dialog.end) onClose();
  }, [done, last, text.length, dialog.end, onClose]);

  useImperativeHandle(ref, () => ({ advance }), [advance]);

  const next = touch ? "Tap" : "Space";
  const hint = !done ? "" : !last ? `${next} ▸` : dialog.end ? "" : `${next} to close`;

  return (
    <div
      role="dialog"
      aria-label={dialog.title}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a, button")) return;
        advance();
      }}
      className={`absolute inset-x-0 z-20 mx-auto w-[min(34rem,calc(100%-2rem))] cursor-pointer select-none ${
        position === "top" ? "top-16" : "bottom-6"
      }`}
    >
      <div className="border-2 border-foreground bg-background p-4 font-mono shadow-[4px_4px_0_0_hsl(var(--foreground))] md:p-5">
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-xs font-medium uppercase tracking-[0.18em]">{dialog.title}</p>
          {dialog.pages.length > 1 && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {page + 1}/{dialog.pages.length}
            </span>
          )}
        </div>

        {/* Screen readers get the whole page at once; the typing is visual only. */}
        <p className="sr-only" aria-live="polite">
          {text}
        </p>
        <p aria-hidden className="mt-3 text-sm leading-relaxed">
          {text.slice(0, shown)}
          <span className="opacity-0">{text.slice(shown)}</span>
        </p>

        {(dialog.links?.length || (dialog.end && last && done)) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {dialog.end && last && done && (
              <>
                <button
                  type="button"
                  onClick={onRead}
                  className="inline-flex items-center gap-1.5 border-2 border-foreground bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-opacity hover:opacity-85"
                >
                  Read the full site
                  <ArrowDown className="h-3.5 w-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={onReplay}
                  className="inline-flex items-center gap-1.5 border-2 border-foreground px-3 py-1.5 text-xs font-medium transition-colors hover:bg-foreground hover:text-background"
                >
                  Play again
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                </button>
              </>
            )}
            {dialog.links?.map((link) => {
              const external = /^https?:/.test(link.href);
              return (
                <a
                  key={link.href}
                  href={link.href}
                  target={external || link.href.endsWith(".pdf") ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1 border border-foreground/40 px-2.5 py-1 text-xs transition-colors hover:border-foreground hover:bg-foreground hover:text-background"
                >
                  {link.label}
                  <ArrowUpRight className="h-3 w-3" aria-hidden />
                </a>
              );
            })}
          </div>
        )}

        <p aria-hidden className="mt-3 h-4 text-right text-xs text-muted-foreground">
          {hint && <span className="animate-pulse">{hint}</span>}
        </p>
      </div>
    </div>
  );
});
