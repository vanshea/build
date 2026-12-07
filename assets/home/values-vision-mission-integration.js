/* Host-page lifecycle support; the supplied animation source stays unchanged. */
(() => {
  document.querySelectorAll('[data-vvm]').forEach(root => {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        root.classList.toggle('vvm-offscreen', !entries[0].isIntersecting);
      }, {threshold:0.35}).observe(root);
    }
    // Reserve half the unused tallest-slide space on mobile, without clipping copy.
    const steps = root.querySelector('.vvm-steps');
    if (steps && document.body.classList.contains('values-homepage')) {
      const slides = [...steps.querySelectorAll('[data-vvm-step]')];
      const mobile = matchMedia('(max-width:860px)');
      const fitCopy = () => {
        const active = steps.querySelector('.is-active') || slides[0];
        if (!mobile.matches || !active) {
          steps.style.removeProperty('--vvm-mobile-copy-height');
          return;
        }
        const tallest = Math.max(...slides.map(slide => slide.offsetHeight));
        steps.style.setProperty('--vvm-mobile-copy-height', `${(tallest + active.offsetHeight) / 2}px`);
      };
      new MutationObserver(fitCopy).observe(steps, {subtree:true, attributes:true, attributeFilter:['class']});
      const resize = new ResizeObserver(fitCopy);
      slides.forEach(slide => resize.observe(slide));
      mobile.addEventListener('change', fitCopy);
      fitCopy();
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
