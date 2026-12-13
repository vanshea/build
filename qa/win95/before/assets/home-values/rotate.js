(() => {
  const root = document.querySelector('[data-message-rotation]');
  if (!root) return;
  const lines = [...root.querySelectorAll('.support-message')];
  const toggle = root.querySelector('[data-rotation-toggle]');
  const next = root.querySelector('[data-rotation-next]');
  const status = root.querySelector('[data-rotation-status]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, paused = false, timer;
  function show(manual = false) {
    lines.forEach((line, i) => {
      line.classList.toggle('is-current', i === index);
      line.setAttribute('aria-hidden', String(i !== index));
    });
    if (manual) status.textContent = lines[index].textContent;
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || motion.matches || document.hidden || root.matches(':hover, :focus-within')) return;
    timer = setTimeout(() => { index = (index + 1) % lines.length; show(); schedule(); }, 8000);
  }
  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Play messages' : 'Pause messages';
    toggle.setAttribute('aria-pressed', String(paused));
    schedule();
  });
  next.addEventListener('click', () => { index = (index + 1) % lines.length; show(true); schedule(); });
  function preference() { toggle.hidden = motion.matches; schedule(); }
  root.classList.add('rotation-ready');
  root.querySelector('.support-controls').hidden = false;
  show();
  ['mouseenter', 'mouseleave', 'focusin'].forEach(name => root.addEventListener(name, schedule));
  root.addEventListener('focusout', () => setTimeout(schedule, 0));
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', preference);
  preference();
})();
