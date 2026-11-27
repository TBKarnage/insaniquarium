export function navigateBackToHub(): void {
  try {
    const isHubHost = window.location.hostname === 'games.burks.pro';
    const cameFromHubRoot =
      isHubHost &&
      typeof document.referrer === 'string' &&
      (document.referrer === 'https://games.burks.pro/' ||
        document.referrer === 'https://games.burks.pro' ||
        document.referrer.startsWith('https://games.burks.pro/?'));

    const doNav = () => {
      if (cameFromHubRoot && window.history.length > 1) {
        window.history.back();
      } else if (isHubHost) {
        window.location.assign('/');
      } else {
        window.location.assign('https://games.burks.pro/');
      }
    };

    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => void;
    };
    if (cameFromHubRoot && typeof docWithVT.startViewTransition === 'function') {
      docWithVT.startViewTransition(doNav);
    } else {
      doNav();
    }
  } catch {
    try {
      window.location.assign('https://games.burks.pro/');
    } catch {
      // Sandboxed iframe ignore
    }
  }
}
