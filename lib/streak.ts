import { addDays } from "./dates";

/**
 * Consecutive days logged, counting back from today.
 * If today isn't logged yet, counting starts at yesterday so the streak
 * doesn't drop to 0 before the user has checked in.
 */
export function calculateStreak(loggedDates: Set<string>, today: string): number {
  let day = loggedDates.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (loggedDates.has(day)) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}
