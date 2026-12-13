// Keep user-initiated pauses local to each illustration. Never animate off screen.
function bindMotion(canvas, button, storageKey, draw) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches;
  try { paused ||= localStorage.getItem(storageKey) === 'true'; } catch {}
  let visible = false;
  let frame, last = 0;

  function tick(now) {
    draw(last ? Math.min(0.06, (now - last) / 1000) : 0);
    last = now;
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    button.setAttribute('aria-pressed', String(!paused));
    button.title = paused ? button.dataset.play : button.dataset.stop;
    button.setAttribute('aria-label', button.title);
    if (button.classList.contains('lab-motion')) button.textContent = button.title;
    if (!paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  button.hidden = false;
  button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem(storageKey, String(paused)); } catch {}
    sync();
  });
  reduce.addEventListener('change', () => {
    if (reduce.matches) {
      paused = true;
      sync();
    }
  });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio > 0;
    sync();
  }, { threshold: [0, 0.001] }).observe(canvas);
  sync();
}
