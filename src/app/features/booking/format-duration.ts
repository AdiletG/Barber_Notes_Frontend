export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) {
    return `${minutes} мин`;
  }

  if (rest === 0) {
    return `${hours} ч`;
  }

  return `${hours} ч ${rest} мин`;
}
