import { parseSegmentStart, seriesIdOfSegment, type CalendarEvent, type Recurrence } from './calendar-events.ts';
import { RRule } from './rrule-library.ts';
import { fromWallTime, toWallTime } from './zoned-time.ts';

export interface TimeRange {
  startMs: number;
  endMs: number;
}

type RecurringEvent = Extract<CalendarEvent, { kind: 'series' | 'segment' }>;
type ChangedOccurrence = Extract<CalendarEvent, { kind: 'changedOccurrence' }>;

export interface Occurrence {
  event: RecurringEvent;
  seriesId: string;
  startMs: number;
  endMs: number;
}

interface SeriesParts {
  series: Extract<CalendarEvent, { kind: 'series' }> | null;
  segments: Extract<CalendarEvent, { kind: 'segment' }>[];
  changedOccurrences: ChangedOccurrence[];
}

const DAY_MS = 86_400_000;
const RULE_PREFIX = 'RRULE:';

// The rule is expanded in the event's own wall time, so a daily 09:30 stays 09:30 across a daylight-saving change.
const expandRules = (event: RecurringEvent, window: TimeRange): number[] => {
  const rule = event.recurrence.rules.find((line) => line.startsWith(RULE_PREFIX));
  if (!rule) return [event.startMs];
  const options = RRule.parseString(rule.slice(RULE_PREFIX.length));
  const { timeZone } = event;
  const expansion = new RRule({
    ...options,
    dtstart: new Date(toWallTime(event.startMs, timeZone)),
    until: options.until ? new Date(toWallTime(options.until.getTime(), timeZone)) : null,
    tzid: null,
  });
  const wallStarts = expansion.between(
    new Date(toWallTime(window.startMs, timeZone) - DAY_MS),
    new Date(toWallTime(window.endMs, timeZone) + DAY_MS),
    true,
  );
  return wallStarts.map((wallStart) => fromWallTime(wallStart.getTime(), timeZone));
};

const occurrenceStarts = (event: RecurringEvent, recurrence: Recurrence, window: TimeRange): number[] =>
  recurrence.occurrenceStartsMs ?? expandRules(event, window);

const segmentStartsOf = (seriesId: string, parts: SeriesParts): number[] => {
  const fromSegments = parts.segments.map((segment) => segment.segmentStartMs);
  const fromChanged = parts.changedOccurrences
    .map((changed) => changed.segmentId)
    .filter((segmentId): segmentId is string => segmentId !== null && seriesIdOfSegment(segmentId) === seriesId)
    .map(parseSegmentStart)
    .filter((start): start is number => start !== null);
  return [...new Set([...fromSegments, ...fromChanged])].sort((left, right) => left - right);
};

const nextSegmentStart = (segmentStarts: number[], afterMs: number): number =>
  segmentStarts.find((start) => start > afterMs) ?? Number.POSITIVE_INFINITY;

const toOccurrences = (event: RecurringEvent, seriesId: string, starts: number[]): Occurrence[] => {
  const durationMs = event.endMs - event.startMs;
  return starts.map((startMs) => ({ event, seriesId, startMs, endMs: startMs + durationMs }));
};

// Each part of a series owns the occurrences from its own start up to the next segment start.
const seriesOccurrences = (seriesId: string, parts: SeriesParts, window: TimeRange): Occurrence[] => {
  const segmentStarts = segmentStartsOf(seriesId, parts);
  const fromSeries = parts.series
    ? toOccurrences(
        parts.series,
        seriesId,
        occurrenceStarts(parts.series, parts.series.recurrence, window).filter(
          (start) => start < (segmentStarts[0] ?? Number.POSITIVE_INFINITY),
        ),
      )
    : [];
  const fromSegments = parts.segments.flatMap((segment) => {
    const cutoff = nextSegmentStart(segmentStarts, segment.segmentStartMs);
    const starts = occurrenceStarts(segment, segment.recurrence, window).filter(
      (start) => start >= segment.segmentStartMs && start < cutoff,
    );
    return toOccurrences(segment, seriesId, starts);
  });
  const replacedStarts = new Set(parts.changedOccurrences.map((changed) => changed.originalStartMs));
  return [...fromSeries, ...fromSegments].filter((occurrence) => !replacedStarts.has(occurrence.startMs));
};

const seriesIdOf = (event: CalendarEvent): string | null => {
  if (event.kind === 'series') return event.id;
  if (event.kind === 'segment' || event.kind === 'changedOccurrence') return event.seriesId;
  return null;
};

const groupBySeries = (events: CalendarEvent[]): Map<string, SeriesParts> => {
  const groups = new Map<string, SeriesParts>();
  for (const event of events) {
    const seriesId = seriesIdOf(event);
    if (seriesId === null) continue;
    const parts = groups.get(seriesId) ?? { series: null, segments: [], changedOccurrences: [] };
    if (event.kind === 'series') parts.series = event;
    if (event.kind === 'segment') parts.segments.push(event);
    if (event.kind === 'changedOccurrence') parts.changedOccurrences.push(event);
    groups.set(seriesId, parts);
  }
  return groups;
};

export const overlaps = (range: TimeRange, day: TimeRange): boolean => range.startMs < day.endMs && range.endMs > day.startMs;

// The occurrences of every series that overlap the day; changed occurrences are separate events and not included.
export const recurringOccurrences = (events: CalendarEvent[], day: TimeRange): Occurrence[] =>
  [...groupBySeries(events)].flatMap(([seriesId, parts]) =>
    seriesOccurrences(seriesId, parts, day).filter((occurrence) => overlaps(occurrence, day)),
  );
