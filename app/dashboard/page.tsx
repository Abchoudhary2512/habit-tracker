import { io } from "next/cache";
import { Flame, ListChecks, Sprout } from "lucide-react";
import { AddHabitForm } from "@/components/add-habit-form";
import { HabitCard } from "@/components/habit-card";
import { ProgressRing } from "@/components/progress-ring";
import { addDays, getLastNDays, getToday } from "@/lib/dates";
import { calculateStreak } from "@/lib/streak";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getUserTimezone } from "@/lib/timezone";
import type { Habit, HabitLog } from "@/types/habit";

const LOG_WINDOW_DAYS = 30;

export default async function DashboardPage() {
  const timezone = await getUserTimezone();
  // "today" depends on the current time, so compute it at request time, never in a prerender.
  await io();
  const today = getToday(timezone);
  const windowStart = addDays(today, -(LOG_WINDOW_DAYS - 1));
  const supabase = createSupabaseServerClient();

  const [habitsRes, logsRes] = await Promise.all([
    supabase
      .from("habits")
      .select("id, name, color, archived, created_at")
      .eq("archived", false)
      .order("created_at", { ascending: true })
      .returns<Habit[]>(),
    supabase
      .from("habit_logs")
      .select("id, habit_id, date")
      .gte("date", windowStart)
      .lte("date", today)
      .returns<HabitLog[]>(),
  ]);

  if (habitsRes.error) throw new Error(habitsRes.error.message);
  if (logsRes.error) throw new Error(logsRes.error.message);

  // habit_id -> set of logged dates
  const logsByHabit = new Map<string, Set<string>>();
  for (const log of logsRes.data) {
    if (!logsByHabit.has(log.habit_id)) logsByHabit.set(log.habit_id, new Set());
    logsByHabit.get(log.habit_id)!.add(log.date);
  }

  const lastWeek = getLastNDays(7, today);
  const habits = habitsRes.data.map((habit) => {
    const dates = logsByHabit.get(habit.id) ?? new Set<string>();
    const doneToday = dates.has(today);
    const streak = calculateStreak(dates, today);
    const streakStart = doneToday ? today : addDays(today, -1);
    return {
      habit,
      doneToday,
      streak,
      streakCapped: streak > 0 && addDays(streakStart, -(streak - 1)) === windowStart,
      week: lastWeek.map((date) => ({ date, done: dates.has(date) })),
    };
  });

  const doneCount = habits.filter((h) => h.doneToday).length;
  const bestStreak = Math.max(0, ...habits.map((h) => h.streak));
  const allDone = habits.length > 0 && doneCount === habits.length;
  const todayLabel = new Date(`${today}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      {/* Summary */}
      <section className="relative overflow-hidden rounded-3xl border bg-card/80 p-6 shadow-sm backdrop-blur-xl">
        <div aria-hidden className="absolute inset-0 bg-top-glow opacity-70" />
        <div className="relative flex items-center gap-5">
          <ProgressRing value={doneCount} total={habits.length} />
          <div className="min-w-0 flex-1">
            <p className="text-sm text-muted-foreground">{todayLabel}</p>
            <h1 className="mt-0.5 text-2xl font-semibold sm:text-3xl">
              {habits.length === 0 ? (
                "Let\u2019s get started"
              ) : allDone ? (
                <span className="text-gradient">Perfect day! 🎉</span>
              ) : (
                <>
                  {doneCount} <span className="text-muted-foreground">of</span> {habits.length} done
                </>
              )}
            </h1>
            {habits.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <Stat icon={<Flame className="size-3.5 text-orange-500" />} label="Best streak" value={`${bestStreak}d`} />
                <Stat icon={<ListChecks className="size-3.5 text-brand" />} label="Habits" value={habits.length} />
              </div>
            )}
          </div>
        </div>
      </section>

      <AddHabitForm />

      {habits.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed bg-card/40 px-6 py-14 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-brand-gradient text-white shadow-lg shadow-brand/30">
            <Sprout className="size-7" />
          </div>
          <p className="mt-4 text-lg font-semibold">No habits yet</p>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Add your first habit above. Start small, like one glass of water, and build from there.
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {habits.map(({ habit, ...rest }) => (
            <li key={habit.id}>
              <HabitCard
                id={habit.id}
                name={habit.name}
                color={habit.color}
                today={today}
                {...rest}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border bg-background/60 px-2.5 py-1">
      {icon}
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </span>
  );
}
