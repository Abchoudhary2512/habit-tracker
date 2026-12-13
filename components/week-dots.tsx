"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatShort } from "@/lib/dates";
import { cn } from "@/lib/utils";

type Props = {
  days: { date: string; done: boolean }[];
  color: string;
  today: string;
};

const weekdayLetter = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "narrow" });

/** Seven circles, oldest to newest, filled when that day is done. */
export function WeekDots({ days, color, today }: Props) {
  return (
    <ol className="flex items-center gap-1.5 sm:gap-2" aria-label="Last 7 days">
      {days.map(({ date, done }) => {
        const label = `${formatShort(date)}: ${done ? "done" : "missed"}`;
        const isToday = date === today;
        return (
          <li key={date} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                "text-[10px] leading-none font-medium text-muted-foreground",
                isToday && "text-foreground",
              )}
            >
              {weekdayLetter(date)}
            </span>
            <Tooltip>
              <TooltipTrigger
                aria-label={label}
                className={cn(
                  "size-4 rounded-full border-2 transition-all duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  isToday && "ring-2 ring-foreground/15 ring-offset-2 ring-offset-card",
                )}
                style={{
                  backgroundColor: done ? color : "transparent",
                  borderColor: done ? color : "var(--border)",
                  // drop-shadow, not box-shadow, so it doesn't clobber the "today" ring
                  filter: done ? `drop-shadow(0 0 4px ${color}88)` : undefined,
                }}
              />
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          </li>
        );
      })}
    </ol>
  );
}
