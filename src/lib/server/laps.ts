import 'server-only';

/** Times the steps of a request with several, for the network panel of the browser that sent it (Server-Timing). */
export function laps() {
  const steps: string[] = [];
  let from = performance.now();
  return {
    lap(step: string): void {
      const now = performance.now();
      steps.push(`${step};dur=${Math.round(now - from)}`);
      from = now;
    },
    header: () => ({ 'server-timing': steps.join(', ') }),
  };
}
