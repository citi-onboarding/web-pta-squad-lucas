export function formatDuration(milliseconds: number) {
  if (milliseconds < 1000) return `${Math.max(0, milliseconds)} ms`;

  const seconds = Math.round(milliseconds / 1000);
  if (seconds < 60) return `${seconds} s`;

  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} s`;
}
