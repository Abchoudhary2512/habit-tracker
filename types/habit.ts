export type Habit = {
  id: string;
  name: string;
  color: string | null;
  archived: boolean;
  created_at: string;
};

export type HabitLog = {
  id: string;
  habit_id: string;
  /** YYYY-MM-DD */
  date: string;
};

/** Every server action returns this, so the client can show errors instead of crashing. */
export type ActionResult = { ok: true } | { ok: false; error: string };
