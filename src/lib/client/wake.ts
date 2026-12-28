'use client';

let asked = false;

/**
 * The free database sleeps after five quiet minutes and takes some seconds to wake. So it is
 * called once per tab as soon as someone reaches for the app (a finger or pointer on the way to
 * a sample deck, a sign-in page opened), and is up by the time they press the button. The front
 * page alone never calls it: most visits, and every robot, let it sleep.
 */
export function wake(): void {
  if (asked || process.env.KT_FAKE_BACKEND === '1') return;
  asked = true;
  void fetch('/api/health')
    .then((res) => res.text())
    .catch(() => {});
}
