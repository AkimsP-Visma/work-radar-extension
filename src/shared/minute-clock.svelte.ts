const MS_PER_MINUTE = 60_000;

// One clock for every card, ticking on each whole minute, so time states and notes move without a new snapshot.
const createMinuteClock = () => {
  let nowMs = $state(Date.now());

  const scheduleTick = (): void => {
    setTimeout(() => {
      nowMs = Date.now();
      scheduleTick();
    }, MS_PER_MINUTE - (Date.now() % MS_PER_MINUTE));
  };
  scheduleTick();

  return {
    get nowMs() {
      return nowMs;
    },
  };
};

export const minuteClock = createMinuteClock();
