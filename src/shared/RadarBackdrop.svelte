<script lang="ts">
  import { sweepDelaySeconds, sweepPeriodSeconds } from './sweep-phase.ts';

  interface Props {
    isAlert: boolean;
    isCentered?: boolean;
  }

  const { isAlert, isCentered = false }: Props = $props();

  const sweepStyle = (isAlertNow: boolean): string => {
    const periodSeconds = sweepPeriodSeconds(isAlertNow);
    return `--sweep-duration: ${periodSeconds}s; --sweep-delay: ${sweepDelaySeconds(Date.now(), periodSeconds)}s`;
  };
</script>

<div class="backdrop" class:alert={isAlert} class:centered={isCentered} aria-hidden="true">
  <div class="dish">
    <!-- Recreated when the period changes so the animation restarts and the delay is the whole phase. -->
    {#key isAlert}
      <div class="sweep" style={sweepStyle(isAlert)}></div>
    {/key}
    {#if isAlert}
      <span class="blip" style="--x: 68%; --y: 30%; --delay: 0s"></span>
      <span class="blip" style="--x: 30%; --y: 62%; --delay: 1.4s"></span>
      <span class="blip" style="--x: 58%; --y: 74%; --delay: 2.8s"></span>
    {/if}
  </div>
</div>

<style>
  .backdrop {
    --radar: #14b8a6;
    position: fixed;
    inset: 0;
    z-index: -1;
    overflow: hidden;
    pointer-events: none;
    opacity: 0.16;
  }
  .backdrop.alert {
    --radar: #f97316;
    opacity: 0.22;
  }
  .backdrop.centered .dish {
    top: 50%;
    left: 50%;
  }
  .dish {
    position: absolute;
    top: 30%;
    left: 78%;
    width: 120vmax;
    aspect-ratio: 1;
    translate: -50% -50%;
    border-radius: 50%;
    background:
      linear-gradient(var(--radar), var(--radar)) center / 1px 100% no-repeat,
      linear-gradient(var(--radar), var(--radar)) center / 100% 1px no-repeat,
      repeating-radial-gradient(circle, transparent 0 9.5%, var(--radar) 9.5% 9.7%, transparent 9.7% 10%);
    -webkit-mask-image: radial-gradient(circle, #000 25%, transparent 70%);
    mask-image: radial-gradient(circle, #000 25%, transparent 70%);
  }
  .sweep {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(from 0deg, transparent 0 78%, color-mix(in srgb, var(--radar) 85%, transparent) 100%);
    animation: spin var(--sweep-duration) linear var(--sweep-delay) infinite;
  }
  .blip {
    position: absolute;
    left: var(--x);
    top: var(--y);
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--radar);
    animation: ping 4.2s ease-out var(--delay) infinite;
  }
  @keyframes spin {
    to {
      rotate: 1turn;
    }
  }
  @keyframes ping {
    0% {
      box-shadow: 0 0 0 0 var(--radar);
      opacity: 1;
    }
    70%,
    100% {
      box-shadow: 0 0 0 28px transparent;
      opacity: 0.2;
    }
  }
</style>
