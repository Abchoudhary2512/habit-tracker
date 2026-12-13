"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { HABIT_COLORS, DEFAULT_HABIT_COLOR } from "@/lib/colors";
import { addDays, getToday, isDateString } from "@/lib/dates";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getUserTimezone } from "@/lib/timezone";
import type { ActionResult } from "@/types/habit";

const MAX_NAME_LENGTH = 100;

// RLS already scopes every query to the user; this is a cheap extra safety net.
async function requireUser(): Promise<boolean> {
  const { userId } = await auth();
  return Boolean(userId);
}

const fail = (error: string): ActionResult => ({ ok: false, error });

export async function createHabit(name: string, color?: string): Promise<ActionResult> {
  if (!(await requireUser())) return fail("You need to be signed in.");

  const trimmed = (name ?? "").trim();
  if (!trimmed) return fail("Give your habit a name.");
  if (trimmed.length > MAX_NAME_LENGTH)
    return fail(`Keep it under ${MAX_NAME_LENGTH} characters.`);

  const safeColor =
    color && (HABIT_COLORS as readonly string[]).includes(color) ? color : DEFAULT_HABIT_COLOR;

  // user_id is filled in by the database from the JWT.
  const supabase = createSupabaseServerClient();
  const { error } = await supabase.from("habits").insert({ name: trimmed, color: safeColor });
  if (error) {
    console.error("createHabit", error);
    return fail("Couldn't save the habit. Try again.");
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function toggleHabit(habitId: string, date: string): Promise<ActionResult> {
  if (!(await requireUser())) return fail("You need to be signed in.");
  if (!habitId || !isDateString(date)) return fail("Invalid request.");

  // Don't allow logging days in the future (one day of slack for time zone edges).
  const today = getToday(await getUserTimezone());
  if (date > addDays(today, 1)) return fail("You can't check off a future day.");

  const supabase = createSupabaseServerClient();
  const { data: existing, error: findError } = await supabase
    .from("habit_logs")
    .select("id")
    .eq("habit_id", habitId)
    .eq("date", date)
    .maybeSingle();
  if (findError) {
    console.error("toggleHabit find", findError);
    return fail("Couldn't update. Try again.");
  }

  const { error } = existing
    ? await supabase.from("habit_logs").delete().eq("id", existing.id)
    : await supabase.from("habit_logs").insert({ habit_id: habitId, date });

  // 23505 = unique violation: a concurrent request already logged it, which is fine.
  if (error && error.code !== "23505") {
    console.error("toggleHabit write", error);
    return fail("Couldn't update. Try again.");
  }

  revalidatePath("/dashboard");
  return { ok: true };
}

export async function deleteHabit(habitId: string): Promise<ActionResult> {
  if (!(await requireUser())) return fail("You need to be signed in.");
  if (!habitId) return fail("Invalid request.");

  // Logs are removed by ON DELETE CASCADE.
  const supabase = createSupabaseServerClient();
  const { error } = await supabase.from("habits").delete().eq("id", habitId);
  if (error) {
    console.error("deleteHabit", error);
    return fail("Couldn't delete the habit. Try again.");
  }

  revalidatePath("/dashboard");
  return { ok: true };
}
