import { cookies } from "next/headers";
import { DEFAULT_TIMEZONE, isValidTimezone, TIMEZONE_COOKIE } from "./dates";

/** The user's time zone from the cookie set by <TimezoneSync />, or the default. */
export async function getUserTimezone(): Promise<string> {
  const tz = (await cookies()).get(TIMEZONE_COOKIE)?.value;
  return isValidTimezone(tz) ? tz : DEFAULT_TIMEZONE;
}
