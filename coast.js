(() => {
  const $ = selector => document.querySelector(selector);
  const menu = $('.menu');
  menu.hidden = false;
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.addEventListener('click', event => {
    const opening = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(opening));
    if (opening && event.detail === 0) $('#navigation a').focus();
  });
  document.addEventListener('click', e => { if (!menu.contains(e.target)) closeMenu(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });
  $('.mast').addEventListener('focusout', e => { if (!$('.mast').contains(e.relatedTarget)) closeMenu(); });

  // Two equal-amplitude waves. The curves and readout use the same phase.
  const phase = $('#phase');
  function plot() {
    const angle = phase.value * Math.PI / 180;
    const curves = [[], [], []];
    for (let x = 0; x <= 500; x += 2) {
      const a = 40 * Math.sin(x * Math.PI / 100);
      const b = 40 * Math.sin(x * Math.PI / 100 + angle);
      [a, b, a + b].forEach((y, i) => curves[i].push(x + ',' + (90 - y).toFixed(2)));
    }
    ['#wave-a', '#wave-b', '#sum'].forEach((id, i) => $(id).setAttribute('d', 'M' + curves[i].join('L')));
    $('#degrees').value = phase.value + '°';
    $('#amplitude').value = (2 * Math.abs(Math.cos(angle / 2))).toFixed(2);
    phase.setAttribute('aria-valuetext', $('#degrees').value);
  }
  phase.addEventListener('input', plot);
  plot();
})();
