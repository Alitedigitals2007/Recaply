export function workingYear(): number {
  return Math.min(new Date().getUTCFullYear(), 2100);
}

export function yearOptions(): number[] {
  const current = workingYear();
  return [current, current - 1, current - 2, current - 3, current - 4];
}
