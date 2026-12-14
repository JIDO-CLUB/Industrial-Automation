(() => {
  const loader = document.getElementById('jido-entry-loader');
  if (!loader) return;

  const minimumDisplay = 1250;
  const fadeDuration = 600;
  const startedAt = performance.now();
  let dismissalScheduled = false;

  const dismiss = () => {
    if (dismissalScheduled) return;
    dismissalScheduled = true;
    const wait = Math.max(0, minimumDisplay - (performance.now() - startedAt));
    window.setTimeout(() => {
      loader.classList.add('is-leaving');
      window.setTimeout(() => loader.remove(), fadeDuration);
    }, wait);
  };

  if (document.readyState === 'complete') dismiss();
  else window.addEventListener('load', dismiss, { once: true });

  // Never leave the screen covering the site if a slow asset stalls the load event.
  window.setTimeout(dismiss, 2200);
})();
