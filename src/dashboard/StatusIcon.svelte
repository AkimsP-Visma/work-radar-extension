<script lang="ts">
  export type StatusIconName = 'check' | 'cross' | 'clock' | 'warning' | 'flag';

  const ICON_PATHS: Record<StatusIconName, string> = {
    check: 'M3 8.5l3.5 3.5L13 4.5',
    cross: 'M4 4l8 8M12 4l-8 8',
    clock: 'M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM8 5v3.2l2 1.3',
    warning: 'M8 2.5l6 10.5H2zM8 6.5v3M8 11.2v.1',
    flag: 'M4 14V2.5M4 3h8l-2 3 2 3H4',
  };

  let { name }: { name: StatusIconName } = $props();
</script>

<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d={ICON_PATHS[name]} />
</svg>
