import { escapeHtml } from './icons.js';
import { questionFigure } from './question-figure.js';
import { scoreQuestion, questionVersions, attemptMatchesQuestions } from '../core/question-engine.js';

const TYPE_LABELS = {
  single: 'Chọn một đáp án',
  'true-false': 'Đúng – Sai',
  numeric: 'Trả lời số',
  short: 'Trả lời ngắn'
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const STATEMENT_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];

function questionMarkup(q, index) {
  const typeLabel = TYPE_LABELS[q.type] || 'Câu hỏi';
  const head = `<legend><span class="lesson-q-meta">Câu ${index + 1} · ${escapeHtml(q.level)} · ${escapeHtml(typeLabel)}</span><span class="lesson-q-prompt">${escapeHtml(q.prompt)}</span></legend>${questionFigure(q)}`;
  if (q.type === 'single') {
    const options = q.options.map((x, idx) => {
      const letter = OPTION_LETTERS[idx] || String.fromCharCode(65 + idx);
      return `<div class="lesson-option-item" data-option-row="${escapeHtml(x.id)}"><label class="lesson-answer"><input type="radio" name="${escapeHtml(q.id)}" value="${escapeHtml(x.id)}"><span class="lesson-radio-mark" aria-hidden="true"></span><span class="lesson-option-letter" aria-hidden="true">${letter}</span><span class="lesson-option-text">${escapeHtml(x.text)}</span></label><div class="lesson-row-feedback" data-option-feedback="${escapeHtml(x.id)}" hidden></div></div>`;
    }).join('');
    return `<fieldset data-question="${escapeHtml(q.id)}">${head}<div class="lesson-options-list">${options}</div><button class="button secondary" type="button" data-check="${escapeHtml(q.id)}">Kiểm tra câu này</button><div data-feedback="${escapeHtml(q.id)}" role="status" hidden></div></fieldset>`;
  }
  if (q.type === 'true-false') {
    const statements = q.statements.map((x, idx) => {
      const letter = STATEMENT_LETTERS[idx] || String.fromCharCode(97 + idx);
      const radioName = `${q.id}-${x.id}`;
      return `<div class="lesson-statement-item" data-statement-row="${escapeHtml(x.id)}"><div class="lesson-statement"><p class="lesson-statement-text"><span class="lesson-statement-letter">${letter})</span> ${escapeHtml(x.text)}</p><div class="lesson-tf-group" role="radiogroup" aria-label="${escapeHtml(x.text)}"><label class="lesson-tf-option"><input type="radio" name="${escapeHtml(radioName)}" value="true" data-statement="${escapeHtml(x.id)}"><span class="lesson-radio-mark" aria-hidden="true"></span><span class="sr-only">Đúng</span></label><label class="lesson-tf-option"><input type="radio" name="${escapeHtml(radioName)}" value="false" data-statement="${escapeHtml(x.id)}"><span class="lesson-radio-mark" aria-hidden="true"></span><span class="sr-only">Sai</span></label></div></div><div class="lesson-row-feedback" data-statement-feedback="${escapeHtml(x.id)}" hidden></div></div>`;
    }).join('');
    return `<fieldset data-question="${escapeHtml(q.id)}">${head}<div class="lesson-statements-list"><div class="lesson-tf-head" aria-hidden="true"><span>Nhận định</span><span>Đúng</span><span>Sai</span></div>${statements}</div><button class="button secondary" type="button" data-check="${escapeHtml(q.id)}">Kiểm tra câu này</button><div data-feedback="${escapeHtml(q.id)}" role="status" hidden></div></fieldset>`;
  }
  if (q.type === 'numeric') {
    return `<fieldset data-question="${escapeHtml(q.id)}">${head}<div class="lesson-written-answer"><label for="written-${escapeHtml(q.id)}">Đáp án số</label><div class="lesson-numeric-row"><input id="written-${escapeHtml(q.id)}" data-written type="text" inputmode="${Math.abs(q.answer) < 1e-3 ? 'text' : 'decimal'}" autocomplete="off"><span class="lesson-unit">${escapeHtml(q.unit)}</span></div><span class="lesson-input-hint">Dùng dấu phẩy thập phân; ví dụ 0,05 hoặc 3,3×10^-19</span></div><button class="button secondary" type="button" data-check="${escapeHtml(q.id)}">Kiểm tra câu này</button><div data-feedback="${escapeHtml(q.id)}" role="status" hidden></div></fieldset>`;
  }
  return `<fieldset data-question="${escapeHtml(q.id)}">${head}<div class="lesson-written-answer"><label for="written-${escapeHtml(q.id)}">Câu trả lời ngắn</label><input id="written-${escapeHtml(q.id)}" data-written type="text" inputmode="text" autocomplete="off"></div><button class="button secondary" type="button" data-check="${escapeHtml(q.id)}">Kiểm tra câu này</button><div data-feedback="${escapeHtml(q.id)}" role="status" hidden></div></fieldset>`;
}

export function mountLessonAssessment(root, { lessonId, questions, progress, store, initialMode = 'practice' }) {
  let mode = initialMode === 'test' ? 'test' : 'practice';
  let firstResults = new Map();
  let wrongOnly = false;
  let confirmSubmit = false;
  let submitted = false;
  // Once a solution has been read in this visit, a test no longer measures what the student knows.
  let solutionsSeen = false;

  const snapshot = store.get();
  const history = (snapshot.history?.[lessonId] ?? []).slice(-5);
  const previous = snapshot.attempts[lessonId];
  const previousWrong = snapshot.practiceWrong?.[lessonId] ?? previous?.wrong ?? [];

  root.innerHTML = `<div class="lesson-assessment-head"><div><span class="tag">Luyện tập có phản hồi</span><h3>Kiểm tra kiến thức (${questions.length} câu)</h3></div><div class="lesson-mode" role="group" aria-label="Chế độ làm bài"><button type="button" data-mode="practice" aria-pressed="${mode === 'practice'}">Luyện tập</button><button type="button" data-mode="test" aria-pressed="${mode === 'test'}">Kiểm tra</button></div></div><div class="lesson-scale" aria-label="Tiến độ bộ câu hỏi"><div class="lesson-scale-track"><span class="lesson-scale-pointer" data-scale-pointer style="left:0%"></span></div><span class="lesson-scale-label" data-scale-label>0/${questions.length} câu đã trả lời</span></div>${previous ? `<p class="lesson-attempt-summary">${attemptMatchesQuestions(previous, questions) ? 'Lần kiểm tra gần nhất' : 'Lần kiểm tra bộ câu/phiên bản trước'}: ${previous.score}% · ${previousWrong.length} câu cần ôn.${history.length > 1 ? ` Các lần làm: ${history.map(x => `${x.score}%`).join(' → ')}.` : ''}</p>` : previousWrong.length ? `<p class="lesson-attempt-summary">Đang luyện tập · ${previousWrong.length} câu cần ôn. Chưa có điểm kiểm tra toàn bài.</p>` : ''}<form data-assessment-form>${questions.map(questionMarkup).join('')}<div class="lesson-assessment-actions"><button class="button primary" type="submit" data-submit ${mode === 'test' ? '' : 'hidden'}>Nộp bài kiểm tra</button><button class="button secondary" type="button" data-restart hidden>Làm lại từ đầu</button>${previousWrong.length ? '<button class="button secondary" type="button" data-review-wrong>Chỉ ôn lại câu sai</button>' : ''}<button class="button ghost" type="button" data-show-all hidden>Hiện tất cả câu</button></div></form><p data-assessment-status role="status" aria-live="polite">${mode === 'test' ? 'Lời giải chỉ hiện sau khi nộp toàn bộ bài.' : ''}</p>`;

  const form = root.querySelector('[data-assessment-form]');
  const status = root.querySelector('[data-assessment-status]');
  const modeButtons = root.querySelectorAll('[data-mode]');
  const feedbackNodes = root.querySelectorAll('[data-feedback]');
  const submitButton = root.querySelector('[data-submit]');
  const restartButton = root.querySelector('[data-restart]');
  const scalePointer = root.querySelector('[data-scale-pointer]');
  const scaleLabel = root.querySelector('[data-scale-label]');

  const setInputsDisabled = disabled => {
    form.querySelectorAll('input, select, textarea').forEach(el => {
      el.disabled = disabled;
    });
  };

  const clearRowFeedback = field => {
    field.querySelectorAll('.is-correct, .is-wrong').forEach(el => {
      el.classList.remove('is-correct', 'is-wrong');
    });
    field.querySelectorAll('.lesson-row-feedback').forEach(el => {
      el.textContent = '';
      el.hidden = true;
    });
  };

  const clearAllFeedback = () => {
    form.querySelectorAll('[data-question]').forEach(clearRowFeedback);
    feedbackNodes.forEach(node => {
      node.hidden = true;
      node.textContent = '';
      node.className = '';
    });
  };

  const getUnansweredInfo = q => {
    const field = form.querySelector(`[data-question="${q.id}"]`);
    if (q.type === 'single') {
      const checked = field.querySelector(`input[name="${q.id}"]:checked`);
      if (!checked) return { missing: true, count: 1, focusEl: field.querySelector(`input[name="${q.id}"]`) };
      return { missing: false, count: 0, focusEl: null };
    }
    if (q.type === 'true-false') {
      let missingCount = 0;
      let firstMissing = null;
      for (const s of q.statements) {
        const checked = field.querySelector(`input[data-statement="${s.id}"]:checked`);
        if (!checked) {
          missingCount += 1;
          if (!firstMissing) firstMissing = field.querySelector(`input[data-statement="${s.id}"]`);
        }
      }
      return { missing: missingCount > 0, count: missingCount, focusEl: firstMissing };
    }
    const input = field.querySelector('[data-written]');
    if (!input.value.trim()) return { missing: true, count: 1, focusEl: input };
    return { missing: false, count: 0, focusEl: null };
  };

  const response = q => {
    const field = form.querySelector(`[data-question="${q.id}"]`);
    if (q.type === 'single') return field.querySelector(`input[name="${q.id}"]:checked`)?.value;
    if (q.type === 'true-false') {
      return Object.fromEntries(q.statements.map(s => {
        const checked = field.querySelector(`input[data-statement="${s.id}"]:checked`);
        return [s.id, checked ? checked.value === 'true' : null];
      }));
    }
    return field.querySelector('[data-written]').value;
  };

  const persistFull = resultsMap => {
    const graded = [...resultsMap.values()];
    const score = graded.length ? Math.round(graded.reduce((sum, x) => sum + x.score, 0) / graded.length) : 0;
    const wrong = [...resultsMap].filter(([, value]) => !value.correct).map(([id]) => id);
    store.record(lessonId, score, wrong, questionVersions(questions));
    progress.quiz(lessonId, score);
    return { score, wrong };
  };

  const renderRowFeedback = (q, userResponse, result) => {
    const field = form.querySelector(`[data-question="${q.id}"]`);
    clearRowFeedback(field);
    if (q.type === 'single') {
      const chosenRow = userResponse ? field.querySelector(`[data-option-row="${userResponse}"]`) : null;
      const correctRow = field.querySelector(`[data-option-row="${q.answer}"]`);
      if (chosenRow && userResponse === q.answer) {
        chosenRow.classList.add('is-correct');
        const slot = chosenRow.querySelector('[data-option-feedback]');
        slot.innerHTML = '<span class="lesson-mark is-correct">✓ Đúng</span>';
        slot.hidden = false;
      } else {
        if (chosenRow) {
          chosenRow.classList.add('is-wrong');
          const slot = chosenRow.querySelector('[data-option-feedback]');
          slot.innerHTML = '<span class="lesson-mark is-wrong">× Chưa đúng</span>';
          slot.hidden = false;
        }
        if (correctRow) {
          correctRow.classList.add('is-correct');
          const slot = correctRow.querySelector('[data-option-feedback]');
          slot.innerHTML = '<span class="lesson-mark is-correct">✓ Đáp án đúng</span>';
          slot.hidden = false;
        }
      }
      return;
    }
    if (q.type === 'true-false' && result.details) {
      for (const statement of q.statements) {
        const detail = result.details.find(x => x.id === statement.id);
        const row = field.querySelector(`[data-statement-row="${statement.id}"]`);
        if (!row) continue;
        const ok = Boolean(detail?.correct);
        row.classList.add(ok ? 'is-correct' : 'is-wrong');
        const slot = row.querySelector('[data-statement-feedback]');
        slot.innerHTML = `<span class="lesson-mark ${ok ? 'is-correct' : 'is-wrong'}">${ok ? '✓ Em chọn đúng' : '× Em chọn chưa đúng'} · nhận định này ${statement.answer ? 'đúng' : 'sai'}</span><span class="lesson-row-explain">${escapeHtml(statement.explanation)}</span>`;
        slot.hidden = false;
      }
    }
  };

  const check = (q, savePractice = true) => {
    const userResponse = response(q);
    const result = scoreQuestion(q, userResponse);
    const first = !firstResults.has(q.id);
    if (first) firstResults.set(q.id, result);

    renderRowFeedback(q, userResponse, result);

    const feedback = form.querySelector(`[data-feedback="${q.id}"]`);
    const prefix = result.correct
      ? '✓ Đúng.'
      : q.type === 'true-false'
        ? `× Đúng ${result.score}% số mệnh đề.`
        : '× Chưa đúng.';
    solutionsSeen = true;
    feedback.innerHTML = `<strong>${escapeHtml(prefix)}</strong>${result.reason ? ` <span class="lesson-why">${escapeHtml(result.reason)}</span>` : ''}<p>${escapeHtml(result.explanation)}</p>${result.correct ? '' : `<p class="lesson-review-hint">Cần ôn: ${escapeHtml(q.review)}</p>`}`;
    feedback.className = result.correct ? 'answer-correct' : 'answer-review';
    feedback.hidden = false;

    if (savePractice) {
      store.trackPractice(lessonId, q.id, result.correct);
      // Later checks follow a shown solution, so they never raise the recorded score.
      if (first && !wrongOnly && firstResults.size === questions.length) persistFull(firstResults);
    }
    return result;
  };

  const updateMode = () => {
    modeButtons.forEach(x => x.setAttribute('aria-pressed', String(x.dataset.mode === mode)));
    root.querySelectorAll('[data-check]').forEach(x => { x.hidden = mode === 'test'; });
    submitButton.hidden = mode !== 'test' || submitted;
    restartButton.hidden = !(mode === 'test' && submitted);
  };

  const updateScale = () => {
    const active = questions.filter(q => !form.querySelector(`[data-question="${q.id}"]`).hidden);
    const total = active.length || 1;
    const answered = active.filter(q => !getUnansweredInfo(q).missing).length;
    const pct = Math.round((answered / total) * 100);
    if (scalePointer) scalePointer.style.left = `${pct}%`;
    if (scaleLabel) scaleLabel.textContent = `${answered}/${active.length} câu đã trả lời`;
  };

  const resetAttempt = () => {
    firstResults = new Map();
    confirmSubmit = false;
    submitted = false;
    form.reset();
    clearAllFeedback();
    setInputsDisabled(false);
    updateMode();
    updateScale();
  };

  updateMode();
  updateScale();

  form.addEventListener('change', () => {
    confirmSubmit = false;
    updateScale();
  });
  form.addEventListener('input', updateScale);

  root.querySelectorAll('[data-check]').forEach(button => button.addEventListener('click', () => {
    const q = questions.find(x => x.id === button.dataset.check);
    if (!q) return;
    const unanswered = getUnansweredInfo(q);
    if (unanswered.missing) {
      const feedback = form.querySelector(`[data-feedback="${q.id}"]`);
      feedback.textContent = q.type === 'true-false'
        ? `Em còn ${unanswered.count} nhận định chưa chọn.`
        : 'Em chưa trả lời câu này.';
      feedback.className = 'answer-review';
      feedback.hidden = false;
      unanswered.focusEl?.focus();
      return;
    }
    check(q, true);
  }));

  modeButtons.forEach(button => button.addEventListener('click', () => {
    if (mode === button.dataset.mode) return;
    mode = button.dataset.mode;
    resetAttempt();
    status.textContent = mode === 'practice'
      ? 'Kiểm tra từng câu để nhận giải thích ngay. Chưa ghi điểm kiểm tra khi chưa hoàn thành đủ câu.'
      : 'Bắt đầu lượt kiểm tra mới. Lời giải chỉ hiện sau khi nộp bài.';
  }));

  restartButton.addEventListener('click', () => {
    resetAttempt();
    status.textContent = 'Bắt đầu lượt kiểm tra mới. Lời giải chỉ hiện sau khi nộp bài.';
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submitted) return;
    const activeQuestions = questions.filter(q => !form.querySelector(`[data-question="${q.id}"]`).hidden);
    const unansweredQuestions = activeQuestions.filter(q => getUnansweredInfo(q).missing);
    if (unansweredQuestions.length > 0 && !confirmSubmit) {
      confirmSubmit = true;
      status.textContent = `Còn ${unansweredQuestions.length} câu chưa trả lời. Bấm Nộp lần nữa để nộp luôn.`;
      return;
    }

    confirmSubmit = false;
    submitted = true;
    const counts = !solutionsSeen;
    firstResults = new Map();
    const runResults = new Map();
    for (const q of activeQuestions) {
      runResults.set(q.id, check(q, false));
    }

    setInputsDisabled(true);
    submitButton.hidden = true;
    restartButton.hidden = false;

    const right = [...runResults.values()].filter(x => x.correct).length;
    if (!wrongOnly && activeQuestions.length === questions.length && !counts) {
      const score = Math.round([...runResults.values()].reduce((sum, x) => sum + x.score, 0) / runResults.size);
      status.textContent = `Kết quả lượt này: ${score}% (${right}/${questions.length} câu đúng hoàn toàn). Em đã xem lời giải trước đó nên điểm này không ghi vào tiến độ. Mở lại bài để làm lượt có tính điểm.`;
    } else if (!wrongOnly && activeQuestions.length === questions.length) {
      const outcome = persistFull(runResults);
      status.textContent = `Đã nộp: ${outcome.score}% · ${right}/${questions.length} câu đúng hoàn toàn · ${outcome.wrong.length ? `${outcome.wrong.length} câu cần ôn lại.` : 'Tất cả câu đều đúng.'}`;
    } else {
      for (const [id, result] of runResults) store.trackPractice(lessonId, id, result.correct);
      status.textContent = `Đã nộp ${activeQuestions.length} câu ôn lại. Chưa thay đổi điểm bài kiểm tra đầy đủ.`;
    }
  });

  root.querySelector('[data-review-wrong]')?.addEventListener('click', () => {
    const current = store.get();
    const wrong = new Set(current.practiceWrong?.[lessonId] ?? current.attempts[lessonId]?.wrong ?? []);
    wrongOnly = true;
    resetAttempt();
    root.querySelectorAll('[data-question]').forEach(field => { field.hidden = !wrong.has(field.dataset.question); });
    root.querySelector('[data-show-all]').hidden = false;
    updateScale();
    status.textContent = `Đang ôn ${wrong.size} câu cần cải thiện. Lượt ôn riêng không ghi đè điểm kiểm tra toàn bài.`;
  });

  root.querySelector('[data-show-all]').addEventListener('click', event => {
    wrongOnly = false;
    resetAttempt();
    root.querySelectorAll('[data-question]').forEach(field => { field.hidden = false; });
    event.currentTarget.hidden = true;
    updateScale();
    status.textContent = 'Đã hiện toàn bộ câu hỏi. Làm đủ câu để ghi điểm mới.';
  });

  if (store.issue()) status.textContent = store.issue();
}
