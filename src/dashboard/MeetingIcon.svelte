<script lang="ts">
  export type MeetingIconName = 'calendar' | 'pin' | 'person' | 'video' | 'external' | 'close' | 'check' | 'question';

  const ICON_PATHS: Record<MeetingIconName, string> = {
    calendar: 'M3 4.5h10v9H3zM3 7.5h10M6 2.5v3M10 2.5v3',
    pin: 'M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14zM8 8a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
    person: 'M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5',
    video: 'M2.5 5h8v6h-8zM10.5 7l3-2v6l-3-2',
    external: 'M9 3h4v4M13 3L7.5 8.5M11 9.5V13H3V5h3.5',
    close: 'M4 4l8 8M12 4l-8 8',
    check: 'M3 8.5l3.5 3.5L13 4.5',
    question: 'M5.8 6a2.2 2.2 0 1 1 3.1 2c-.6.3-.9.8-.9 1.4v.4M8 12.2v.1',
  };

  let { name, size = 16 }: { name: MeetingIconName; size?: number } = $props();
</script>

<svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={ICON_PATHS[name]} />
</svg>
