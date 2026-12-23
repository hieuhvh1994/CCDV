function showQuestions(questions, progress, current, language, selectQuestion) {
  const en = language === 'en';
  const dialog = document.createElement('dialog');
  dialog.className = 'questions-panel';
  dialog.setAttribute('aria-labelledby', 'questions-title');
  dialog.innerHTML = `
    <h2 id="questions-title">Item Review</h2>
    <p>${en ? 'Select a question to open it. O indicates a question flagged for review.' : 'Chọn một dòng để mở câu hỏi. O là câu đã đánh dấu xem lại.'}</p>
    <div class="questions-scroll">
      <table aria-labelledby="questions-title">
        <thead><tr><th scope="col">Sequence</th><th scope="col">Question</th>
          <th scope="col">Result</th><th scope="col">Review</th><th scope="col">Status</th>
        </tr></thead>
        <tbody></tbody>
      </table>
    </div>
    <footer><button type="button" autofocus>‹ Back</button></footer>`;

  const body = dialog.querySelector('tbody');
  const splitter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
  function preview(stem) {
    const text = String(stem || '').trim().replace(/\s+/g, ' ');
    const sentence = splitter ? splitter.segment(text).containing(0)?.segment || ''
      : text.match(/^.*?[.!?](?=\s|$)/)?.[0] || text;
    const chars = Array.from(sentence.trim());
    return chars.length > 80 ? chars.slice(0, 79).join('').trimEnd() + '…' : sentence.trim();
  }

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
      result.setAttribute('aria-label', answer.ok ? (en ? 'Correct' : 'Đúng') : (en ? 'Incorrect' : 'Sai'));
    }
    const flag = row.insertCell();
    if (progress.f[q.qid]) {
      flag.textContent = 'O';
      flag.setAttribute('aria-label', en ? 'Flagged' : 'Đã đánh dấu xem lại');
    }
    row.insertCell().textContent = answer ? 'Complete' : 'Incomplete';
  });

  // Keep the quiz shortcuts inactive while navigating the table.
  dialog.addEventListener('keydown', event => event.stopPropagation());
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  dialog.querySelector('footer button').onclick = () => dialog.close();
  body.onclick = event => {
    const row = event.target.closest('tr');
    if (!row) return;
    dialog.close();
    selectQuestion(row.sectionRowIndex);
  };
  document.body.append(dialog);
  dialog.showModal();
  body.rows[current]?.scrollIntoView({ block: 'center' });
}
