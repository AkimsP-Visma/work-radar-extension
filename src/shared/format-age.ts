const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

export const formatAge = (timestamp: string, now: Date = new Date()): string => {
  const elapsedMinutes = Math.max(
    0,
    Math.floor((now.getTime() - new Date(timestamp).getTime()) / MILLISECONDS_PER_MINUTE),
  );
  if (elapsedMinutes < MINUTES_PER_HOUR) return `${elapsedMinutes}m`;
  if (elapsedMinutes < MINUTES_PER_DAY) return `${Math.floor(elapsedMinutes / MINUTES_PER_HOUR)}h`;
  return `${Math.floor(elapsedMinutes / MINUTES_PER_DAY)}d`;
};
