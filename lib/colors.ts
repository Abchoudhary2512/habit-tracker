export const HABIT_COLORS = [
  "#10b981", // emerald
  "#3b82f6", // blue
  "#8b5cf6", // violet
  "#f43f5e", // rose
  "#f59e0b", // amber
  "#06b6d4", // cyan
] as const;

export const DEFAULT_HABIT_COLOR = HABIT_COLORS[0];

export function habitColor(color: string | null | undefined): string {
  return color && (HABIT_COLORS as readonly string[]).includes(color)
    ? color
    : DEFAULT_HABIT_COLOR;
}
