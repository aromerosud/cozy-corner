"use client";

import { useEffect, useId, useReducer, useState } from "react";
import {
  DEFAULT_BREAK_MINUTES,
  MAX_BREAK_MINUTES,
  MIN_BREAK_MINUTES,
  breakTimerReducer,
  clampMinutes,
  createInitialState,
  formatRemaining,
} from "@/features/wellness/services/break-timer-reducer";
import type { BreakTimerStatus } from "@/features/wellness/types/break-timer";

const PRESET_MINUTES = [5, 10, 15] as const;

const STATUS_MESSAGES: Record<BreakTimerStatus, string> = {
  idle: "Ready when you are. Pick a length and take a moment for yourself.",
  running: "Enjoy your break. Stretch, sip some water, rest your eyes.",
  paused: "Break paused. Resume whenever you like.",
  completed: "Break complete. Nice work taking care of yourself!",
  cancelled: "No worries. You can start another break whenever you like.",
};

const primaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const secondaryButton =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const activePresetButton =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-brand bg-brand px-3.5 py-2 text-sm font-medium text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const inactivePresetButton =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-warm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

interface BreakTimerProps {
  initialMinutes?: number;
}

export default function BreakTimer({
  initialMinutes = DEFAULT_BREAK_MINUTES,
}: BreakTimerProps) {
  const safeInitialMinutes = clampMinutes(initialMinutes);
  const [state, dispatch] = useReducer(
    breakTimerReducer,
    safeInitialMinutes,
    (mins) => createInitialState(mins),
  );
  // The custom field keeps its own text while the student is typing, so
  // clearing it or typing a partial number does not reset the length. The
  // value is validated and applied when it is a valid number, and corrected
  // when the student leaves the field.
  const [customInput, setCustomInput] = useState(() =>
    String(safeInitialMinutes),
  );
  const durationInputId = useId();
  const { status, durationMinutes, remainingMs } = state;

  function handleCustomChange(value: string) {
    setCustomInput(value);

    const minutes = Number(value);
    const isValid =
      value.trim() !== "" &&
      Number.isInteger(minutes) &&
      minutes >= MIN_BREAK_MINUTES &&
      minutes <= MAX_BREAK_MINUTES;

    if (isValid) {
      dispatch({ type: "set-duration", minutes });
    }
  }

  function handleCustomBlur() {
    // An empty field goes back to the last valid length.
    if (customInput.trim() === "") {
      setCustomInput(String(durationMinutes));
      return;
    }

    const minutes = clampMinutes(Number(customInput));

    dispatch({ type: "set-duration", minutes });
    setCustomInput(String(minutes));
  }

  function handlePresetClick(minutes: number) {
    dispatch({ type: "set-duration", minutes });
    setCustomInput(String(minutes));
  }

  // Recompute from the end timestamp on every tick so the display stays
  // accurate even if the tab is throttled in the background.
  useEffect(() => {
    if (status !== "running") {
      return;
    }

    const intervalId = window.setInterval(() => {
      dispatch({ type: "tick", now: Date.now() });
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [status]);

  const isActive = status === "running" || status === "paused";
  const totalMs = durationMinutes * 60_000;
  const progress = Math.min(
    100,
    Math.max(0, ((totalMs - remainingMs) / totalMs) * 100),
  );

  return (
    <section
      aria-labelledby="break-timer-heading"
      className="rounded-2xl border border-border bg-surface p-5 shadow-sm transition-colors sm:p-6"
    >
      <h2
        id="break-timer-heading"
        className="font-serif text-xl font-semibold text-foreground sm:text-2xl"
      >
        Break Timer
      </h2>
      <p className="mt-1 text-sm text-muted">
        An optional, gentle reminder to rest. It never affects your classes,
        assignments, or notes.
      </p>

      <div className="mt-6 flex flex-col items-center gap-4">
        <p
          role="timer"
          aria-label="Time remaining in your break"
          className="font-serif text-5xl font-semibold tabular-nums text-foreground sm:text-6xl"
        >
          {formatRemaining(remainingMs)}
        </p>

        <div
          aria-hidden="true"
          className="h-2 w-full max-w-sm overflow-hidden rounded-full bg-surface-warm"
        >
          <div
            className="h-full rounded-full bg-sage transition-[width] duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p
          role="status"
          aria-live="polite"
          className="text-center text-sm text-muted"
        >
          {STATUS_MESSAGES[status]}
        </p>
      </div>

      <fieldset
        disabled={isActive}
        className="mt-6 border-t border-border pt-5 disabled:opacity-60"
      >
        <legend className="sr-only">Break length</legend>
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="text-sm font-medium text-foreground">Length:</span>
          {PRESET_MINUTES.map((minutes) => (
            <button
              key={minutes}
              type="button"
              aria-pressed={durationMinutes === minutes}
              onClick={() => handlePresetClick(minutes)}
              className={
                durationMinutes === minutes
                  ? activePresetButton
                  : inactivePresetButton
              }
            >
              {minutes} min
            </button>
          ))}

          <div className="flex items-center gap-2 sm:ml-2">
            <label htmlFor={durationInputId} className="text-sm text-muted">
              Custom (minutes)
            </label>
            <input
              id={durationInputId}
              type="number"
              inputMode="numeric"
              min={MIN_BREAK_MINUTES}
              max={MAX_BREAK_MINUTES}
              value={customInput}
              onChange={(event) => handleCustomChange(event.target.value)}
              onBlur={handleCustomBlur}
              className="min-h-11 w-20 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            />
          </div>
        </div>
      </fieldset>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {status === "running" && (
          <button
            type="button"
            onClick={() => dispatch({ type: "pause", now: Date.now() })}
            className={primaryButton}
          >
            Pause
          </button>
        )}

        {status === "paused" && (
          <button
            type="button"
            onClick={() => dispatch({ type: "resume", now: Date.now() })}
            className={primaryButton}
          >
            Resume
          </button>
        )}

        {isActive && (
          <>
            <button
              type="button"
              onClick={() => dispatch({ type: "complete" })}
              className={secondaryButton}
            >
              Finish break
            </button>
            <button
              type="button"
              onClick={() => dispatch({ type: "cancel" })}
              className={secondaryButton}
            >
              Cancel
            </button>
          </>
        )}

        {(status === "idle" ||
          status === "completed" ||
          status === "cancelled") && (
            <button
              type="button"
              onClick={() => dispatch({ type: "start", now: Date.now() })}
              className={primaryButton}
            >
              {status === "idle" ? "Start break" : "Start another break"}
            </button>
          )}

        {(status === "completed" || status === "cancelled") && (
          <button
            type="button"
            onClick={() => dispatch({ type: "reset" })}
            className={secondaryButton}
          >
            Reset
          </button>
        )}
      </div>
    </section>
  );
}