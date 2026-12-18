(() => {
  'use strict';

  const STARTER = "Read the tutoring instructions and problem set in this file. Act as Gel'fy and begin the lesson.";
  const list = document.getElementById('lesson-list');
  const filters = document.getElementById('chapter-filters');
  const count = document.getElementById('lesson-count');
  const loadError = document.getElementById('load-error');
  const dialog = document.getElementById('lesson-dialog');
  const dialogTitle = document.getElementById('lesson-dialog-title');
  const dialogChapter = document.getElementById('dialog-chapter');
  const dialogDownload = document.getElementById('dialog-download');
  const dialogContent = document.getElementById('lesson-content');
  const toast = document.getElementById('toast');
  const clipboardHelp = document.getElementById('clipboard-help');
  let lessons = [];
  let selectedChapter = 'all';
  let previousFocus = null;
  let currentSection = null;
  let lessonLoadId = 0;
  let toastTimer;
  let closingFromHash = false;
  let navigationPending = false;

  const shortChapters = {
    '1': 'Getting ready', '2': 'Limits', '3': 'Derivatives',
    '4': 'Applications', '5': 'Integration', '6': 'Areas'
  };

  function sectionKey(section) {
    return `section-${String(section).replace(/\./g, '-')}`;
  }

  function iconDownload() {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M12 3v12m-4-4 4 4 4-4M4 16v4h16v-4');
    svg.append(path);
    return svg;
  }

  function buttonFilter(chapter, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-button';
    button.dataset.chapter = chapter;
    button.textContent = label;
    button.setAttribute('aria-pressed', String(chapter === selectedChapter));
    button.setAttribute('aria-controls', 'lesson-list');
    return button;
  }

  function renderFilters() {
    const chapters = [...new Map(lessons.map(lesson => [String(lesson.chapter), lesson])).values()];
    const fragment = document.createDocumentFragment();
    fragment.append(buttonFilter('all', 'All sections'));
    for (const lesson of chapters) {
      const chapter = String(lesson.chapter);
      fragment.append(buttonFilter(chapter, shortChapters[chapter] || lesson.chapterTitle));
    }
    filters.replaceChildren(fragment);
  }

  function lessonCard(lesson) {
    const card = document.createElement('article');
    card.className = 'lesson-card';
    card.dataset.section = lesson.section;
    const headingId = `card-${sectionKey(lesson.section)}`;
    card.setAttribute('aria-labelledby', headingId);

    const meta = document.createElement('div');
    meta.className = 'lesson-meta';
    const badge = document.createElement('span');
    badge.className = 'section-badge';
    badge.textContent = `Section ${lesson.section}`;
    const problems = document.createElement('span');
    problems.className = 'problem-count';
    problems.textContent = `${lesson.groups} problems`;
    meta.append(badge, problems);

    const heading = document.createElement('h4');
    heading.id = headingId;
    heading.textContent = lesson.title;

    const actions = document.createElement('div');
    actions.className = 'card-actions';
    const read = document.createElement('a');
    read.className = 'read-link';
    read.href = `#${sectionKey(lesson.section)}`;
    read.dataset.open = lesson.section;
    read.setAttribute('aria-label', `Read problems for Section ${lesson.section}: ${lesson.title}`);
    read.textContent = 'Read problems ';
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    read.append(arrow);
    const download = document.createElement('a');
    download.className = 'download-link';
    download.href = lesson.download;
    download.download = lesson.file;
    download.setAttribute('aria-label', `Download lesson for Section ${lesson.section}: ${lesson.title}`);
    download.append(iconDownload(), document.createTextNode('Download'));
    actions.append(download, read);
    card.append(meta, heading, actions);
    return card;
  }

  function renderLessons() {
    const visible = lessons.filter(lesson => selectedChapter === 'all' || String(lesson.chapter) === selectedChapter);
    const groups = new Map();
    for (const lesson of visible) {
      const key = String(lesson.chapter);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(lesson);
    }
    const fragment = document.createDocumentFragment();
    for (const [chapter, group] of groups) {
      const section = document.createElement('section');
      section.className = 'chapter-group';
      section.setAttribute('aria-labelledby', `chapter-${chapter}`);
      const heading = document.createElement('div');
      heading.className = 'chapter-heading';
      const number = document.createElement('span');
      number.className = 'chapter-number';
      number.textContent = chapter.padStart(2, '0');
      number.setAttribute('aria-hidden', 'true');
      const title = document.createElement('h3');
      title.id = `chapter-${chapter}`;
      title.textContent = group[0].chapterTitle;
      const total = document.createElement('span');
      total.className = 'chapter-total';
      total.textContent = `${group.length} ${group.length === 1 ? 'section' : 'sections'}`;
      heading.append(number, title, total);
      const grid = document.createElement('div');
      grid.className = 'lesson-grid';
      for (const lesson of group) grid.append(lessonCard(lesson));
      section.append(heading, grid);
      fragment.append(section);
    }
    list.replaceChildren(fragment);
    list.setAttribute('aria-busy', 'false');
    count.textContent = visible.length === lessons.length
      ? `${lessons.length} sections`
      : `${visible.length} of ${lessons.length} sections`;
    for (const filter of filters.querySelectorAll('button')) {
      filter.setAttribute('aria-pressed', String(filter.dataset.chapter === selectedChapter));
    }
  }

  function announce(message) {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('is-visible');
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }

  async function copyStarter(button) {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(STARTER);
        copied = true;
      } else {
        const input = document.createElement('textarea');
        input.value = STARTER;
        input.setAttribute('aria-hidden', 'true');
        input.style.cssText = 'position:fixed;left:-9999px;top:0';
        // A textarea inside an open dialog remains in the active focus scope.
        (dialog.open ? dialog : document.body).append(input);
        input.select();
        copied = document.execCommand('copy');
        input.remove();
        button.focus({ preventScroll: true });
      }
    } catch (_) {
      copied = false;
    }
    if (copied) {
      clipboardHelp.hidden = true;
      const label = button.querySelector('span');
      if (!button.dataset.copyLabel) button.dataset.copyLabel = label.textContent;
      clearTimeout(button.copyLabelTimer);
      label.textContent = 'Copied!';
      announce('Starter message copied. You’re ready to begin.');
      button.copyLabelTimer = setTimeout(() => { label.textContent = button.dataset.copyLabel; }, 2400);
    } else {
      clipboardHelp.querySelector('span').textContent = STARTER;
      clipboardHelp.hidden = false;
      announce('Select and copy the starter message shown on the page.');
      if (dialog.open) {
        const fallback = document.createElement('p');
        fallback.className = 'clipboard-help';
        fallback.textContent = STARTER;
        fallback.style.userSelect = 'all';
        const oldFallback = dialog.querySelector('.clipboard-help');
        if (oldFallback) oldFallback.remove();
        dialog.querySelector('.dialog-actions').after(fallback);
      }
    }
  }

  async function openLesson(lesson, trigger, updateHash = true) {
    const loadId = ++lessonLoadId;
    if (trigger) previousFocus = trigger;
    else if (!dialog.open) previousFocus = document.activeElement;
    currentSection = lesson.section;
    dialogChapter.textContent = lesson.chapterTitle;
    dialogTitle.textContent = `Section ${lesson.section} — ${lesson.title}`;
    dialogDownload.href = lesson.download;
    dialogDownload.download = lesson.file;
    dialogDownload.setAttribute('aria-label', `Download lesson for Section ${lesson.section}: ${lesson.title}`);
    dialogContent.setAttribute('aria-busy', 'true');
    const loading = document.createElement('p');
    loading.className = 'loading-message';
    loading.textContent = 'Getting your problems ready…';
    dialogContent.replaceChildren(loading);
    const oldFallback = dialog.querySelector('.clipboard-help');
    if (oldFallback) oldFallback.remove();
    if (!dialog.open) dialog.showModal();
    document.body.classList.add('dialog-is-open');
    dialog.scrollTop = 0;
    dialogTitle.focus({ preventScroll: true });
    if (updateHash && location.hash !== `#${sectionKey(lesson.section)}`) {
      // A lesson is a navigable view: Back closes it and Forward opens it again.
      history.pushState({ gelfyLesson: lesson.section }, '', `${location.pathname}${location.search}#${sectionKey(lesson.section)}`);
    }
    try {
      const response = await fetch(lesson.html);
      if (!response.ok) throw new Error(`Lesson request failed (${response.status})`);
      const markup = await response.text();
      if (loadId !== lessonLoadId) return;
      // Fragments are generated from the reviewed course Markdown in this repository.
      dialogContent.innerHTML = markup;
    } catch (_) {
      if (loadId !== lessonLoadId) return;
      const error = document.createElement('p');
      error.className = 'problem-error';
      error.textContent = 'These problems couldn’t load just now. You can still use “Download lesson” above to get the complete file.';
      dialogContent.replaceChildren(error);
    } finally {
      if (loadId === lessonLoadId) dialogContent.setAttribute('aria-busy', 'false');
    }
  }

  function syncHash() {
    navigationPending = false;
    const key = location.hash.slice(1);
    const lesson = lessons.find(item => sectionKey(item.section) === key);
    if (lesson) {
      if (!dialog.open || currentSection !== lesson.section) openLesson(lesson, null, false);
    } else if (dialog.open) {
      closingFromHash = true;
      dialog.close();
    }
  }

  function requestCloseLesson() {
    if (!dialog.open || navigationPending) return;
    // For views opened here, return to the existing prior entry. This keeps
    // Close and Escape from adding duplicate lesson-list entries.
    if (history.state && history.state.gelfyLesson === currentSection) {
      navigationPending = true;
      history.back();
      return;
    }
    // A directly opened or manually entered section link has no known parent
    // entry. Close it in place, without sending the visitor to another site.
    history.replaceState(null, '', `${location.pathname}${location.search}#lessons`);
    syncHash();
  }

  filters.addEventListener('click', event => {
    const button = event.target.closest('button[data-chapter]');
    if (!button) return;
    selectedChapter = button.dataset.chapter;
    renderLessons();
  });
  list.addEventListener('click', event => {
    const trigger = event.target.closest('a[data-open]');
    if (!trigger || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const lesson = lessons.find(item => item.section === trigger.dataset.open);
    if (!lesson) return;
    event.preventDefault();
    openLesson(lesson, trigger);
  });
  document.querySelectorAll('[data-copy-starter]').forEach(button => {
    button.addEventListener('click', () => copyStarter(button));
  });
  document.getElementById('dialog-close').addEventListener('click', requestCloseLesson);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    requestCloseLesson();
  });
  document.getElementById('print-lesson').addEventListener('click', () => window.print());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) requestCloseLesson();
  });
  dialog.addEventListener('close', () => {
    ++lessonLoadId;
    document.body.classList.remove('dialog-is-open');
    dialogContent.setAttribute('aria-busy', 'false');
    if (!closingFromHash && location.hash.startsWith('#section-')) {
      history.replaceState(null, '', `${location.pathname}${location.search}#lessons`);
    }
    closingFromHash = false;
    currentSection = null;
    if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
      previousFocus.focus({ preventScroll: true });
    }
  });
  window.addEventListener('hashchange', syncHash);
  window.addEventListener('popstate', syncHash);

  async function init() {
    try {
      const response = await fetch('data/lessons.json');
      if (!response.ok) throw new Error(`Lesson list request failed (${response.status})`);
      const data = await response.json();
      if (!Array.isArray(data) || !data.length) throw new Error('The lesson list is empty');
      lessons = data.map(lesson => ({ ...lesson, section: String(lesson.section), chapter: String(lesson.chapter) }));
      renderFilters();
      renderLessons();
      syncHash();
    } catch (_) {
      list.setAttribute('aria-busy', 'false');
      count.textContent = 'The complete lesson set is still available.';
      loadError.hidden = false;
    }
  }
  init();
})();
