/** The visitor's display name, typed on the home page before picking a Wrapped type. */

export const USERNAME_KEY = "recaply:username";

export function getStoredUsername(): string | null {
  try {
    const v = window.localStorage.getItem(USERNAME_KEY)?.trim();
    return v ? v.slice(0, 60) : null;
  } catch {
    return null;
  }
}

export function setStoredUsername(name: string): void {
  try {
    const v = name.trim().slice(0, 60);
    if (v) window.localStorage.setItem(USERNAME_KEY, v);
  } catch {
    // storage blocked/private mode — the in-page state still carries the name
  }
}
