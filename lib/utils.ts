import { clsx } from "clsx";

export function cn(...inputs: Array<string | false | null | undefined>) {
  return clsx(inputs);
}

export function formatCountdown(turnExpiresAt: number | null) {
  if (!turnExpiresAt) {
    return "--";
  }

  const remaining = Math.max(0, Math.ceil((turnExpiresAt - Date.now()) / 1000));
  return remaining.toString().padStart(2, "0");
}
