"use client";

import { Check, Flame, Trash2 } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteHabit, toggleHabit } from "@/app/dashboard/actions";
import { WeekDots } from "@/components/week-dots";
import { Button } from "@/components/ui/button";
import { GlowingEffect } from "@/components/ui/glowing-effect";
import { habitColor } from "@/lib/colors";
import { cn } from "@/lib/utils";

type Props = {
  id: string;
  name: string;
  color: string | null;
  today: string;
  doneToday: boolean;
  week: { date: string; done: boolean }[];
  streak: number;
  /** True when the streak reaches the end of the fetched window, so it may be longer. */
  streakCapped: boolean;
};

export function HabitCard({ id, name, color, today, doneToday, week, streak, streakCapped }: Props) {
  const [optimisticDone, setOptimisticDone] = useOptimistic(doneToday);
  const [isToggling, startToggle] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [confirming, setConfirming] = useState(false);
  // Bumped on each check so the pop animation replays.
  const [popKey, setPopKey] = useState(0);

  const dotColor = habitColor(color);
  // Streak and today's dot follow the optimistic checkbox.
  const shownStreak = streak + (Number(optimisticDone) - Number(doneToday));
  const shownWeek = week.map((d) => (d.date === today ? { ...d, done: optimisticDone } : d));

  function onToggle() {
    const next = !optimisticDone;
    if (next) setPopKey((k) => k + 1);
    startToggle(async () => {
      setOptimisticDone(next);
      try {
        const result = await toggleHabit(id, today);
        if (!result.ok) toast.error(result.error);
      } catch {
        toast.error("Couldn't reach the server. Try again.");
      }
      // When the transition ends, the optimistic value is replaced by the server's.
    });
  }

  function onDelete() {
    startDelete(async () => {
      try {
        const result = await deleteHabit(id);
        if (result.ok) toast.success(`Deleted “${name}”`);
        else toast.error(result.error);
      } catch {
        toast.error("Couldn't reach the server. Try again.");
      }
      setConfirming(false);
    });
  }

  return (
    <div
      className={cn(
        "group relative rounded-2xl border bg-card/80 p-4 shadow-sm backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg dark:shadow-black/20",
        isDeleting && "pointer-events-none scale-[0.98] opacity-50",
      )}
    >
      {/* Aceternity glowing border that follows the cursor */}
      <GlowingEffect disabled={false} glow proximity={64} spread={40} inactiveZone={0.01} borderWidth={2} />

      {/* Habit color accent */}
      <span
        aria-hidden
        className="absolute inset-y-4 left-0 w-1 rounded-r-full transition-opacity"
        style={{ backgroundColor: dotColor, opacity: optimisticDone ? 1 : 0.35 }}
      />

      <div className="relative flex items-center gap-4">
        <button
          type="button"
          role="checkbox"
          aria-checked={optimisticDone}
          aria-label={`Mark ${name} as done today`}
          onClick={onToggle}
          disabled={isDeleting}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 outline-none hover:scale-105 focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-95",
          )}
          style={
            optimisticDone
              ? {
                  backgroundColor: dotColor,
                  borderColor: dotColor,
                  color: "white",
                  boxShadow: `0 6px 20px -4px ${dotColor}99`,
                }
              : { borderColor: dotColor, backgroundColor: `${dotColor}12` }
          }
        >
          {/* keyed so the pop replays on every check without remounting the button */}
          <span key={popKey} className={cn(popKey > 0 && optimisticDone && "animate-pop")}>
            <Check
              className={cn("size-5 transition-all duration-300", optimisticDone ? "scale-100 opacity-100" : "scale-50 opacity-0")}
              strokeWidth={3}
            />
          </span>
        </button>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "truncate font-medium transition-colors",
                optimisticDone && "text-muted-foreground line-through decoration-2",
              )}
              style={optimisticDone ? { textDecorationColor: `${dotColor}aa` } : undefined}
            >
              {name}
            </span>
          </div>
          <WeekDots days={shownWeek} color={dotColor} today={today} />
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold tabular-nums transition-colors",
              shownStreak > 0
                ? "bg-orange-500/10 text-orange-600 dark:bg-orange-400/10 dark:text-orange-400"
                : "bg-muted text-muted-foreground",
            )}
            title={`${shownStreak} day streak`}
            aria-label={`${shownStreak} day streak`}
          >
            <Flame className="size-4" />
            {shownStreak}
            {streakCapped && optimisticDone === doneToday ? "+" : ""}
          </span>

          {confirming ? (
            <div className="flex items-center gap-1">
              <Button variant="destructive" size="xs" onClick={onDelete} disabled={isDeleting}>
                {isDeleting ? "Deleting…" : "Delete"}
              </Button>
              <Button variant="ghost" size="xs" onClick={() => setConfirming(false)} disabled={isDeleting}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={`Delete ${name}`}
              onClick={() => setConfirming(true)}
              disabled={isToggling}
              className="text-muted-foreground opacity-60 transition-opacity group-hover:opacity-100 hover:text-destructive focus-visible:opacity-100"
            >
              <Trash2 />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
