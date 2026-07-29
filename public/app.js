document.addEventListener('DOMContentLoaded', () => {
  const createCard = document.getElementById('create-card');
  const resultCard = document.getElementById('result-card');

  const secretForm = document.getElementById('secret-form');
  const secretInput = document.getElementById('secret-input');
  const ttlSelect = document.getElementById('ttl-select');
  const createBtn = document.getElementById('create-btn');

  const fileDropzone = document.getElementById('file-dropzone');
  const fileInput = document.getElementById('file-input');
  const dropzonePrompt = document.getElementById('dropzone-prompt');
  const dropzoneSelected = document.getElementById('dropzone-selected');
  const fileNameText = document.getElementById('file-name-text');
  const fileSizeText = document.getElementById('file-size-text');
  const removeFileBtn = document.getElementById('remove-file-btn');

  const generatedLinkInput = document.getElementById('generated-link');
  const copyLinkBtn = document.getElementById('copy-link-btn');
  const tokenDisplay = document.getElementById('token-display');
  const expiresDisplay = document.getElementById('expires-display');
  const openLinkBtn = document.getElementById('open-link-btn');
  const createAnotherBtn = document.getElementById('create-another-btn');

  let attachedFile = null;

  // File dropzone handlers
  fileDropzone.addEventListener('click', (e) => {
    if (e.target !== removeFileBtn) {
      fileInput.click();
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      handleFileSelected(fileInput.files[0]);
    }
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    fileDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      fileDropzone.classList.add('dragover');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    fileDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      fileDropzone.classList.remove('dragover');
    }, false);
  });

  fileDropzone.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    if (dt.files && dt.files[0]) {
      handleFileSelected(dt.files[0]);
    }
  });

  function handleFileSelected(file) {
    if (file.size > 10 * 1024 * 1024) {
      alert('File size exceeds maximum allowed limit of 10MB');
      return;
    }
    attachedFile = file;
    fileNameText.textContent = file.name;
    fileSizeText.textContent = formatBytes(file.size);
    dropzonePrompt.classList.add('hidden');
    dropzoneSelected.classList.remove('hidden');
  }

  removeFileBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    attachedFile = null;
    fileInput.value = '';
    dropzoneSelected.classList.add('hidden');
    dropzonePrompt.classList.remove('hidden');
  });

  // Create Secret Form Submit
  secretForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const secret = secretInput.value.trim();
    const ttl = parseInt(ttlSelect.value, 10);

    if (!secret && !attachedFile) {
      alert('Please enter a secret message or attach a file.');
      return;
    }

    createBtn.disabled = true;
    createBtn.innerHTML = '<span>⏳ Encrypting & Storing...</span>';

    try {
      const formData = new FormData();
      if (secret) formData.append('secret', secret);
      if (ttl) formData.append('ttl', ttl);
      if (attachedFile) formData.append('file', attachedFile);

      const response = await fetch('/api/secrets', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok && data.status === 'success') {
        generatedLinkInput.value = data.data.retrievalUrl;
        tokenDisplay.textContent = data.data.token;
        expiresDisplay.textContent = new Date(data.data.expiresAt).toLocaleString();
        openLinkBtn.href = data.data.retrievalUrl;

        createCard.classList.add('hidden');
        resultCard.classList.remove('hidden');
      } else {
        alert(data.message || 'Failed to create secret');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while creating secret.');
    } finally {
      createBtn.disabled = false;
      createBtn.innerHTML = '<span>🔥 Generate One-Time Link</span>';
    }
  });

  // Copy Link Action
  copyLinkBtn.addEventListener('click', () => {
    generatedLinkInput.select();
    navigator.clipboard.writeText(generatedLinkInput.value);
    const origText = copyLinkBtn.textContent;
    copyLinkBtn.textContent = 'Copied! ✅';
    setTimeout(() => { copyLinkBtn.textContent = origText; }, 2000);
  });

  // Create Another Secret Reset
  createAnotherBtn.addEventListener('click', () => {
    attachedFile = null;
    secretInput.value = '';
    fileInput.value = '';
    dropzoneSelected.classList.add('hidden');
    dropzonePrompt.classList.remove('hidden');
    resultCard.classList.add('hidden');
    createCard.classList.remove('hidden');
  });

  function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
});
