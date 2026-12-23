/*
 * Gear button: colour modes for typical and colour-blind vision, shared by both exam pages.
 * Loaded in <head> without defer, so the saved mode applies before the first paint.
 * The colours themselves are in css/exam-frame.css, under [data-cvd=...].
 */
(function () {
  const KEY = 'ccdv-color';
  const root = document.documentElement;
  const modes = [
    ['normal', ['Bình thường', 'Standard'],
      ['Mắt nhìn màu bình thường', 'Typical colour vision'], ''],
    ['redgreen', ['Đỏ–lục', 'Red–green'],
      ['Mù màu đỏ–lục (phổ biến nhất)', 'Red–green colour blindness (most common)'],
      'Deuteranomaly, Deuteranopia, Protanomaly, Protanopia'],
    ['tritan', ['Xanh–vàng', 'Blue–yellow'],
      ['Mù màu xanh dương–vàng', 'Blue–yellow colour blindness'],
      'Tritanomaly, Tritanopia'],
    ['mono', ['Đơn sắc', 'Monochrome'],
      ['Mù màu hoàn toàn, tương phản cao', 'Total colour blindness, high contrast'],
      'Achromatopsia'],
  ];
  const text = pair => pair[root.lang === 'en' ? 1 : 0];

  let saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  root.dataset.cvd = modes.some(([id]) => id === saved) ? saved : 'normal';

  function build() {
    const wrap = document.createElement('div');
    wrap.className = 'colorsel';
    wrap.innerHTML = `
      <button type="button" class="btn themeb" id="bColor" aria-expanded="false" aria-controls="colorMenu">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.8 1.17V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.9-1.08l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.09 14H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.17-2.8l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.09V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.8 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0 1.17 2.8H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
      </button>
      <fieldset class="colormenu" id="colorMenu" hidden>
        <legend></legend>
        ${modes.map(([id, , , types]) => `
        <label>
          <input type="radio" name="color-mode" value="${id}">
          <span class="colorname"><b></b><small></small>${types && `<small class="cvdtypes" lang="en">${types}</small>`}</span>
          <span class="swatch" data-cvd="${id}" aria-hidden="true"><i class="ok">✓</i><i class="bad">✕</i><i class="kw">Aa</i></span>
        </label>`).join('')}
      </fieldset>`;
    const button = wrap.querySelector('button');
    const menu = wrap.querySelector('fieldset');

    function label() {
      const title = text(['Chế độ màu', 'Colour mode']);
      button.title = title;
      button.setAttribute('aria-label', title);
      menu.querySelector('legend').textContent = text(['Chế độ màu', 'Colour mode']);
      menu.querySelectorAll('label').forEach((row, i) => {
        row.querySelector('b').textContent = text(modes[i][1]);
        row.querySelector('small').textContent = text(modes[i][2]);
      });
    }
    function setOpen(open) {
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open) menu.querySelector('input:checked').focus();
    }

    menu.querySelector(`input[value="${root.dataset.cvd}"]`).checked = true;
    menu.addEventListener('change', event => {
      root.dataset.cvd = event.target.value;
      try { localStorage.setItem(KEY, event.target.value); } catch (e) {}
    });
    button.addEventListener('click', () => setOpen(menu.hidden));
    document.addEventListener('click', event => { if (!wrap.contains(event.target)) setOpen(false); });
    // Keep the quiz shortcuts (arrows, A–F, Enter) inactive while the menu is open.
    wrap.addEventListener('keydown', event => {
      if (menu.hidden) return;
      event.stopPropagation();
      if (event.key === 'Escape') { setOpen(false); button.focus(); }
    });

    label();
    new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['lang'] });
    document.getElementById('bTheme').after(wrap);
  }
  document.addEventListener('DOMContentLoaded', build);
})();
