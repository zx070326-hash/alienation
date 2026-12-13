(() => {
  const en = document.documentElement.lang === 'en';
  function connect(id, render) {
    const control = document.getElementById(id);
    if (!control) return;
    const panel = control.closest('.trial');
    const finding = panel.querySelector('.finding');
    const initial = finding.textContent;
    const update = () => {
      const output = panel.querySelector('output');
      if (output) output.value = control.value;
      finding.textContent = render(panel, Number(control.value), initial);
    };
    control.addEventListener('input', update);
    update();
    panel.querySelector('.choices').hidden = false;
  }

  connect('remaining', (panel, extra, initial) => {
    const answered = 6 + extra;
    const cells = panel.querySelectorAll('.slots')[1].children;
    for (let i = 6; i < cells.length; i++) {
      cells[i].className = extra < 0 ? 'wait' : i < answered ? 'ok' : 'no';
    }
    panel.querySelector('[data-count]').textContent = extra < 0 ? '6 / 6' : answered + ' / 10';
    if (extra < 0) return initial;
    if (extra === 2) return en
      ? 'Both methods get eight right. The apparent lead vanishes when the denominators match.'
      : '两种方法都答对八道。把分母补齐，原来领先的 20 个百分点就消失了。';
    if (extra < 2) return en
      ? 'The revision gets ' + answered + ' right out of ten, behind the baseline despite its perfect start.'
      : '新方法答对 ' + answered + ' 道，少于原来的八道。前六道全对，整组成绩却落后了。';
    return en
      ? 'The revision gets ' + answered + ' right out of ten. It wins on total correct answers, but the deadline result still stands.'
      : '新方法一共答对 ' + answered + ' 道，补完后超过了原方法。若按截止时刻交出的正确答案计，原方法仍然领先。';
  });

  connect('seam', (panel, r) => {
    panel.querySelector('.heat-bar').style.setProperty('--seam', r);
    const side = Math.round(1000 / (2 + r)) / 10;
    const share = Math.round(1000 - 20 * side) / 10;
    panel.querySelectorAll('.heat-label b').forEach((label, i) => {
      label.textContent = (i === 1 ? share : side) + '%';
    });
    const gain = ((2 + r) / (1 + r)).toFixed(2);
    return en
      ? 'The interface takes ' + share + '% of the temperature drop. Doubling both conductivities raises heat flow to ' + gain + ' times the original.'
      : '界面占总温差的 ' + share + '%。两层导热率翻倍后，热流变为原来的 ' + gain + ' 倍。';
  });

  connect('contrast', (panel, k) => {
    const values = [(1 + k) / 2, 2 * k / (1 + k)];
    panel.querySelectorAll('.modulus').forEach((row, i) => {
      row.querySelector('b').textContent = values[i].toFixed(2);
      row.querySelector('i').style.width = (100 * values[i] / 20.5) + '%';
    });
    // Round the exact ratio (1 + k)² / (4k) in hundredths, including half ties.
    const ratio = (Math.round(25 * (1 + k) ** 2 / k) / 100).toFixed(2);
    return en
      ? 'Along the layers, the effective modulus is ' + ratio + ' times the value across them.'
      : '沿层面压，等效模量是垂直层面压的 ' + ratio + ' 倍。';
  });
})();
