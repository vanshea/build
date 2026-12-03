/* Host-page lifecycle support; the supplied animation source stays unchanged. */
(() => {
  document.querySelectorAll('[data-vvm]').forEach(root => {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        root.classList.toggle('vvm-offscreen', !entries[0].isIntersecting);
      }, {threshold:0.35}).observe(root);
    }
    let resume = false;
    document.addEventListener('visibilitychange', () => {
      const button = root.querySelector('[data-vvm-pause]');
      if (!button || button.hidden) return;
      if (document.hidden) {
        resume = button.getAttribute('aria-pressed') === 'false';
        if (resume) button.click();
      } else if (resume) {
        resume = false;
        if (button.getAttribute('aria-pressed') === 'true') button.click();
      }
    });
  });
})();
