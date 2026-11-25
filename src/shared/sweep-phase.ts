const CALM_SWEEP_PERIOD_SECONDS = 120;
const ALERT_SWEEP_PERIOD_SECONDS = 60;
const MILLISECONDS_PER_SECOND = 1000;

export const sweepPeriodSeconds = (isAlert: boolean): number =>
  isAlert ? ALERT_SWEEP_PERIOD_SECONDS : CALM_SWEEP_PERIOD_SECONDS;

// Negative so the animation begins partway through its turn instead of at the start.
export const sweepDelaySeconds = (nowMilliseconds: number, periodSeconds: number): number =>
  -((nowMilliseconds / MILLISECONDS_PER_SECOND) % periodSeconds);
