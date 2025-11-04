function loadLocalPapers() {
  try {
    return JSON.parse(localStorage.getItem('uic_papers') || '[]');
  } catch (e) {
    return [];
  }
}

function ensureIds(arr, start = 1000) {
  let n = start;
  arr.forEach(p => { if (!p.id) p.id = n++; });
  return arr;
}

function getAll() {
  const s = Array.isArray(STATIC_PAPERS) ? STATIC_PAPERS.slice() : [];
  const l = loadLocalPapers();
  ensureIds(l, 2000);
  ensureIds(s, 1000);
  return l.concat(s);
}

function createCard(p) {
  const div = document.createElement('div');
  div.className = 'paper-card';
  div.innerHTML = `
    <div class='paper-title'>${p.title}</div>
    <div class='paper-meta'>${p.subject} • Sem ${p.semester} • ${p.exam_type} • ${p.year}</div>
    <div class='paper-actions'>
      <button class='bookmark' data-id='${p.id}'>
        ${(JSON.parse(localStorage.getItem('uic_bookmarks') || '[]')).includes(p.id) ? 'Bookmarked' : 'Bookmark'}
      </button>
      <a class='btn view' data-file='${encodeURIComponent(p.file_url)}' data-id='${p.id}' href='javascript:void(0)'>View</a>
      <a class='btn' href='${p.file_url}' download>Download</a>
    </div>`;
  return div;
}

function render(list) {
  const c = document.getElementById('papersList');
  c.innerHTML = '';
  list.forEach(p => c.appendChild(createCard(p)));

  c.querySelectorAll('.view').forEach(btn => {
    btn.onclick = () => openModal(decodeURIComponent(btn.dataset.file), btn.dataset.id);
  });

  c.querySelectorAll('.bookmark').forEach(b => {
    b.onclick = () => {
      const id = Number(b.dataset.id);
      const arr = JSON.parse(localStorage.getItem('uic_bookmarks') || '[]');
      const i = arr.indexOf(id);
      if (i >= 0) {
        arr.splice(i, 1);
        b.textContent = 'Bookmark';
      } else {
        arr.push(id);
        b.textContent = 'Bookmarked';
      }
      localStorage.setItem('uic_bookmarks', JSON.stringify(arr));
    };
  });
}

function applyFilters(all) {
  const sem = document.getElementById('semesterSelect').value;
  const exam = document.getElementById('examSelect').value;
  const year = document.getElementById('yearFilter').value;
  const q = (document.getElementById('searchInput').value || '').toLowerCase();
  return all.filter(p =>
    (!sem || p.semester == sem) &&
    (!exam || p.exam_type == exam) &&
    (!year || p.year == year) &&
    ((p.title + ' ' + p.subject).toLowerCase().includes(q))
  );
}

function openModal(file) {
  const m = document.getElementById('pdfModal');
  const c = document.getElementById('pdfCanvas');
  m.classList.add('show');
  document.body.style.overflow = 'hidden';
  c.innerHTML = `<embed src="${file}" type="application/pdf" width="100%" height="100%">`;
  document.getElementById('modalDownload').href = file;
  document.getElementById('openFull').href = file;
}

function closeModal() {
  const m = document.getElementById('pdfModal');
  m.classList.remove('show');
  document.body.style.overflow = '';
  document.getElementById('pdfCanvas').innerHTML = '<p id="noFile">No file selected.</p>';
}

document.addEventListener('DOMContentLoaded', () => {
  const all = getAll();
  render(all);
  document.getElementById('applyBtn').onclick = () => render(applyFilters(all));
  document.getElementById('searchInput').oninput = () => render(applyFilters(all));
  document.getElementById('showBookmarks').onclick = () => {
    const bm = JSON.parse(localStorage.getItem('uic_bookmarks') || '[]');
    render(getAll().filter(p => bm.includes(p.id)));
  };
  document.getElementById('modalClose').onclick = closeModal;
  document.getElementById('pdfModal').addEventListener('click', e => {
    if (e.target === document.getElementById('pdfModal')) closeModal();
  });
});
