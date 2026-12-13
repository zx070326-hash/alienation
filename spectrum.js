// Illustrative spectra. Isolation in dB is the gap between the two power traces.
function drawIsolationBand(ctx, { state, isDist, px0, py0, pw, ph, compact, accent, coral, isDark }) {
  const en = document.documentElement.lang === 'en';
  const target = state.ixDb;
  const width = isDist
    ? Math.min(22, 11 + (state.a - 1) * 10.5)
    : state.n * Math.PI / Math.acos(10 ** (-target / 20));
  const half = width / 2;
  const order = isDist ? 6 : Math.min(10, state.n * 2);
  const forward = f => isDist
    ? .4 + .9 * (Math.abs(f) / 12) ** 4
    : .35 + 1.4 * (1 - 1 / (1 + (Math.abs(f) / (half * 1.12)) ** (order + 2)));
  // Set the gap to exactly the target at both edges of the shaded band.
  const gap = f => (target + 5) / (1 + (5 / target) * (Math.abs(f) / half) ** order);
  const x = f => px0 + (f + 12) * pw / 24;
  const y = db => py0 + Math.min(42, db) * ph / 42;

  ctx.save();
  ctx.fillStyle = isDark ? 'rgba(115,200,239,0.16)' : 'rgba(27,94,130,0.12)';
  ctx.fillRect(x(-half), py0, x(half) - x(-half), ph);
  function trace(loss, color, weight, dash) {
    ctx.beginPath();
    ctx.moveTo(px0, y(loss(-12)));
    for (const [start, end] of [[-12, -half], [-half, half], [half, 12]]) {
      for (let i = 1; i <= 96; i++) {
        const f = start + (end - start) * i / 96;
        ctx.lineTo(x(f), y(loss(f)));
      }
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.setLineDash(dash);
    ctx.stroke();
  }
  trace(f => forward(f) + target, coral, 1, [3, 4]);
  trace(f => forward(f) + gap(f), coral, 2.2, [7, 4]);
  trace(forward, accent, 2.5, []);
  ctx.fillStyle = coral;
  for (const edge of [-half, half]) {
    ctx.beginPath();
    ctx.arc(x(edge), y(forward(edge) + target), compact ? 5 : 3.5, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (!compact) {
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '600 11px ui-monospace, monospace';
    const label = isDist ? (en ? 'Single pass' : '单程示意') : 'B / Ω ≈ ' + width.toFixed(2);
    ctx.fillText(label + '   ·   ' + target + ' dB', x(0), py0 - 8);
  }
  ctx.restore();
}
