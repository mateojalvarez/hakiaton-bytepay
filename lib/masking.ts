export function maskName(full: string): string {
  if (!full.trim()) return "—";
  const parts = full.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 1) + "***";
  }
  return parts[0] + " " + parts[parts.length - 1].slice(0, 1) + ".";
}
