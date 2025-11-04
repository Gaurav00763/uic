// js/upload_local.js
// Local uploader: stores metadata in localStorage under 'uic_papers'.
// Files are stored as blob URLs (session). For permanent hosting use a server.

(function(){
  const form = document.getElementById('uploadForm');
  const fileInput = document.getElementById('fileInput');
  const dropArea = document.getElementById('dropArea');
  const fileInfo = document.getElementById('fileInfo');
  const previewNo = document.getElementById('previewNo');
  const previewDetails = document.getElementById('previewDetails');
  const previewOpen = document.getElementById('previewOpen');
  const previewDownload = document.getElementById('previewDownload');
  const recentList = document.getElementById('recentList');
  const msg = document.getElementById('msg');
  const clearBtn = document.getElementById('clearBtn');

  let selectedFile = null;

  // Helpers
  function humanSize(bytes){
    if(!bytes) return '';
    const units = ['B','KB','MB','GB'];
    let i=0; let n = bytes;
    while(n >= 1024 && i < units.length-1){ n/=1024; i++; }
    return `${n.toFixed(1)} ${units[i]}`;
  }

  function showMessage(text, time=3000){
    msg.textContent = text;
    setTimeout(()=> msg.textContent = '', time);
  }

  function updatePreview(file){
    if(!file){
      previewNo.textContent = 'No file selected yet.';
      previewDetails.innerHTML = '';
      previewOpen.style.display = 'none';
      previewDownload.style.display = 'none';
      return;
    }
    previewNo.textContent = file.name;
    previewDetails.innerHTML = `<div class="small-muted">${file.type || 'application/pdf'} • ${humanSize(file.size)}</div>`;
    const blobUrl = URL.createObjectURL(file);
    previewOpen.onclick = () => window.open(blobUrl, '_blank');
    previewDownload.href = blobUrl;
    previewDownload.download = file.name;
    previewOpen.style.display = 'inline-block';
    previewDownload.style.display = 'inline-block';
  }

  // Drag & drop handlers
  ['dragenter','dragover'].forEach(ev=>{
    dropArea.addEventListener(ev, (e)=>{
      e.preventDefault(); e.stopPropagation();
      dropArea.classList.add('dragover');
    });
  });
  ['dragleave','drop'].forEach(ev=>{
    dropArea.addEventListener(ev, (e)=>{
      e.preventDefault(); e.stopPropagation();
      dropArea.classList.remove('dragover');
    });
  });
  dropArea.addEventListener('click', ()=> fileInput.click());
  dropArea.addEventListener('drop', (e)=>{
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if(f) handleFileSelection(f);
  });
  fileInput.addEventListener('change', (e)=>{
    const f = e.target.files && e.target.files[0];
    if(f) handleFileSelection(f);
  });

  function handleFileSelection(f){
    // validation (PDF only)
    if(f.type !== 'application/pdf' && !f.name.toLowerCase().endsWith('.pdf')){
      fileInfo.textContent = 'Please select a PDF file.';
      showMessage('Only PDF files are allowed.');
      return;
    }
    selectedFile = f;
    fileInfo.textContent = `${f.name} • ${humanSize(f.size)}`;
    updatePreview(f);
  }

  // Storage helpers
  function loadLocalPapers(){
    try{ return JSON.parse(localStorage.getItem('uic_papers') || '[]'); } catch(e){ return []; }
  }
  function saveLocalPapers(arr){
    localStorage.setItem('uic_papers', JSON.stringify(arr));
  }

  function renderRecent(){
    const arr = loadLocalPapers();
    recentList.innerHTML = '';
    if(arr.length === 0){ recentList.innerHTML = '<div class="small-muted">No uploads yet.</div>'; return; }
    arr.slice(0,10).forEach(item=>{
      const el = document.createElement('div');
      el.className = 'recent-item';
      el.innerHTML = `
        <div style="flex:1">
          <div style="font-weight:700">${item.title}</div>
          <div class="recent-meta">${item.subject || '—'} • Sem ${item.semester || '-'} • ${item.exam_type || '-'} • ${item.year || '-'}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center">
          <button class="small-btn view" data-file="${encodeURIComponent(item.file_url)}">View</button>
          <a class="small-btn" href="${item.file_url}" download="${(item.title||'paper').replace(/[^a-z0-9\\.\\-]/gi,'_')}.pdf">Download</a>
          <button class="small-btn danger remove" data-id="${item.id}">Remove</button>
        </div>`;
      recentList.appendChild(el);
    });

    // attach listeners
    recentList.querySelectorAll('.view').forEach(b=>{
      b.onclick = ()=> window.open(decodeURIComponent(b.getAttribute('data-file')), '_blank');
    });
    recentList.querySelectorAll('.remove').forEach(b=>{
      b.onclick = ()=>{
        const id = b.getAttribute('data-id');
        let arr = loadLocalPapers();
        arr = arr.filter(x => String(x.id) !== String(id));
        saveLocalPapers(arr);
        renderRecent();
        showMessage('Removed upload.');
      };
    });
  }

  // Form submit
  form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    if(!selectedFile){
      showMessage('Select a PDF file before adding.');
      return;
    }
    // read metadata
    const title = document.getElementById('title').value.trim() || selectedFile.name.replace(/\\.pdf$/i,'');
    const subject = document.getElementById('subject').value.trim();
    const semester = document.getElementById('semester').value.trim();
    const exam_type = document.getElementById('exam_type').value;
    const year = document.getElementById('year').value.trim();

    // create blob URL (session)
    const blobUrl = URL.createObjectURL(selectedFile);

    // create record
    const rec = {
      id: Date.now(),
      title, subject, semester, exam_type, year,
      file_url: blobUrl,
      uploader: 'Local',
      uploaded_at: (new Date()).toISOString()
    };

    const arr = loadLocalPapers();
    arr.unshift(rec);
    saveLocalPapers(arr);

    // reset form fields (keep fields but clear file)
    selectedFile = null;
    fileInput.value = '';
    fileInfo.textContent = '';
    updatePreview(null);
    renderRecent();
    showMessage('Added locally — open Browse page to view it.');
  });

  clearBtn.addEventListener('click', ()=>{
    if(!confirm('Clear all local uploads? This will remove them from your browser storage.')) return;
    localStorage.removeItem('uic_papers');
    renderRecent();
    showMessage('All local uploads cleared.');
  });

  // initialize
  updatePreview(null);
  renderRecent();

})();
