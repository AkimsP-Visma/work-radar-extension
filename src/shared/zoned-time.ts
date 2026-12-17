// A "wall time" is a zone's local clock reading stored as if it were UTC, the form the rrule library expands in.

const formatters = new Map<string, Intl.DateTimeFormat>();

const formatterFor = (timeZone: string): Intl.DateTimeFormat => {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
};

const zoneOffsetMs = (instantMs: number, timeZone: string): number => {
  const parts = Object.fromEntries(
    formatterFor(timeZone)
      .formatToParts(new Date(instantMs))
      .map(({ type, value }) => [type, Number(value)]),
  );
  const wallMs = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return wallMs - Math.floor(instantMs / 1000) * 1000;
};

export const toWallTime = (instantMs: number, timeZone: string): number =>
  instantMs + zoneOffsetMs(instantMs, timeZone);

// Two passes find the offset that holds at the result, also next to a daylight-saving change.
export const fromWallTime = (wallMs: number, timeZone: string): number => {
  const guess = wallMs - zoneOffsetMs(wallMs, timeZone);
  return wallMs - zoneOffsetMs(guess, timeZone);
};
