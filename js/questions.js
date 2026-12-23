/*
 * "Questions" screen: statistics, filters and the question table.
 * The page owns the state; `quiz` is how this screen reads and changes it:
 *   language, selects [{ id, label, html }]
 *   read() -> { questions, scope, progress, current, status, filters, shuffled }
 *   matches(question, status), setFilter(id, value), shuffle(), clear(), reset(), open(index)
 */
function showQuestions(quiz) {
  const en = quiz.language === 'en';
  const text = (vi, english) => en ? english : vi;
  const dialog = document.createElement('dialog');
  dialog.className = 'questions-panel';
  dialog.setAttribute('aria-labelledby', 'questions-title');
  dialog.innerHTML = `
    <h2 id="questions-title">Questions</h2>
    <p>${text('Chọn một dòng để mở câu hỏi. O là câu đã đánh dấu xem lại.', 'Select a question to open it. O indicates a question flagged for review.')}</p>
    <div class="questions-head">
      <div class="questions-stats"></div>
      <button type="button" class="questions-toggle" aria-controls="questions-tools">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v2.2a2 2 0 0 1-.6 1.4L15 12v7l-6 2v-8.5L4.5 7.6A2 2 0 0 1 4 6.2V4z"/></svg>
        <span></span>
      </button>
    </div>
    <div class="questions-tools" id="questions-tools">
      <div class="questions-selects">${quiz.selects.map(s =>
        `<label><span>${s.label}</span><select data-id="${s.id}">${s.html}</select></label>`).join('')}</div>
      <div class="questions-actions">
        <button type="button" data-action="shuffle"></button>
        <button type="button" data-action="clear"></button>
        <button type="button" data-action="reset"></button>
      </div>
    </div>
    <div class="questions-filters" role="group" aria-label="${text('Lọc theo trạng thái', 'Filter by status')}"></div>
    <div class="questions-scroll">
      <table aria-labelledby="questions-title">
        <thead><tr><th scope="col">Sequence</th><th scope="col">Question</th>
          <th scope="col">Result</th><th scope="col">Review</th><th scope="col">Status</th>
        </tr></thead>
        <tbody></tbody>
      </table>
      <div class="questions-empty" role="status" hidden>${text('Không có câu nào khớp bộ lọc.', 'No questions match the filters.')}</div>
    </div>
    <footer><button type="button" autofocus>‹ Back</button></footer>`;

  const $ = selector => dialog.querySelector(selector);
  const body = $('tbody');
  const splitter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
  function preview(stem) {
    const line = String(stem || '').trim().replace(/\s+/g, ' ');
    const sentence = splitter ? splitter.segment(line).containing(0)?.segment || ''
      : line.match(/^.*?[.!?](?=\s|$)/)?.[0] || line;
    const chars = Array.from(sentence.trim());
    return chars.length > 80 ? chars.slice(0, 79).join('').trimEnd() + '…' : sentence.trim();
  }

  // The toggle names the active selects while they are folded away.
  const toggle = $('.questions-toggle');
  let toolsOpen = false;
  function labelToggle() {
    const active = quiz.selects.filter(s => quiz.read().filters[s.id] !== 'all').map(s => s.label);
    $('.questions-toggle span').textContent = toolsOpen ? text('Thu gọn bộ lọc', 'Hide filters')
      : text('Bộ lọc', 'Filters') + (active.length ? ` (${active.join(', ')})` : '');
    toggle.classList.toggle('active', !toolsOpen && active.length > 0);
    toggle.setAttribute('aria-expanded', String(toolsOpen));
    $('.questions-tools').hidden = !toolsOpen;
  }
  toggle.onclick = () => { toolsOpen = !toolsOpen; labelToggle(); };

  const statuses = [
    ['all', text('Tất cả', 'All')],
    ['todo', text('Chưa làm', 'Not done')],
    ['done', text('Đã làm', 'Done')],
    ['ok', text('✓ Đúng', '✓ Correct')],
    ['bad', text('✕ Sai', '✕ Incorrect')],
    ['flag', 'O Review'],
  ];
  const chips = statuses.map(([status]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.dataset.status = status;
    chip.onclick = () => { quiz.setFilter('fStatus', status); refresh(); };
    return chip;
  });
  $('.questions-filters').append(...chips);

  dialog.querySelectorAll('select').forEach(select => {
    select.options[0].textContent = text('Tất cả', 'All');
    select.onchange = () => { quiz.setFilter(select.dataset.id, select.value); refresh(); };
  });

  const answeredCount = () => quiz.read().questions.filter(q => quiz.matches(q, 'done')).length;
  function labelActions() {
    const n = answeredCount();
    const shuffle = $('[data-action=shuffle]'), clear = $('[data-action=clear]'), reset = $('[data-action=reset]');
    shuffle.textContent = quiz.read().shuffled ? text('Theo thứ tự', 'In order') : text('Xáo câu', 'Shuffle');
    clear.textContent = text(`Xoá đáp án đang lọc (${n})`, `Clear filtered answers (${n})`);
    clear.disabled = !n;
    reset.textContent = text('Làm lại tất cả', 'Reset all');
  }
  $('.questions-actions').onclick = event => {
    const action = event.target.closest('button')?.dataset.action;
    if (!action) return;
    quiz[action]();
    refresh();
  };

  function refresh() {
    const { questions, scope, progress, current, status, filters } = quiz.read();
    const count = key => scope.filter(q => quiz.matches(q, key)).length;
    const correct = count('ok'), wrong = count('bad'), done = correct + wrong;
    $('.questions-stats').innerHTML = [
      ['', text('Đã làm', 'Answered'), `${done}/${scope.length}`],
      ['correct', text('✓ Đúng', '✓ Correct'), correct],
      ['incorrect', text('✕ Sai', '✕ Incorrect'), wrong],
      ['', text('Chính xác', 'Accuracy'), done ? Math.round(correct / done * 100) + '%' : '–'],
    ].map(([cls, label, value]) => `<span class="${cls}">${label} <b>${value}</b></span>`).join('');

    chips.forEach((chip, i) => {
      const [key, label] = statuses[i];
      chip.textContent = `${label} (${count(key)})`;
      chip.setAttribute('aria-pressed', String(key === status));
    });
    dialog.querySelectorAll('select').forEach(select => {
      select.value = filters[select.dataset.id];
      select.classList.toggle('active', select.value !== 'all');
    });
    labelActions();
    labelToggle();

    body.replaceChildren();
    questions.forEach((q, i) => {
      const row = body.insertRow();
      const answer = progress.a[q.qid];
      row.insertCell().textContent = i + 1;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = preview(q.base.stem) || `Question ${i + 1}`;
      button.title = button.textContent;
      if (i === current) button.setAttribute('aria-current', 'true');
      row.insertCell().append(button);
      const result = row.insertCell();
      if (answer) {
        result.className = answer.ok ? 'correct' : 'incorrect';
        result.textContent = answer.ok ? '✓' : '✕';
        result.setAttribute('aria-label', answer.ok ? text('Đúng', 'Correct') : text('Sai', 'Incorrect'));
      }
      const flag = row.insertCell();
      if (progress.f[q.qid]) {
        flag.textContent = 'O';
        flag.setAttribute('aria-label', text('Đã đánh dấu xem lại', 'Flagged'));
      }
      row.insertCell().textContent = answer ? 'Complete' : 'Incomplete';
    });
    $('table').hidden = !questions.length;
    $('.questions-empty').hidden = !!questions.length;
    $('.questions-scroll').scrollTop = 0;
  }

  // Keep the quiz shortcuts inactive while this screen is open.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  const close = () => { dialog.close(); dialog.remove(); };
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  $('footer button').onclick = close;
  body.onclick = event => {
    const row = event.target.closest('tr');
    if (!row) return;
    close();
    quiz.open(row.sectionRowIndex);
  };
  refresh();
  document.body.append(dialog);
  dialog.showModal();
  body.rows[quiz.read().current]?.scrollIntoView({ block: 'center' });
}
