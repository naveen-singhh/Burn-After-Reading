document.addEventListener('DOMContentLoaded', () => {
  const stateLanding = document.getElementById('state-landing');
  const stateRevealed = document.getElementById('state-revealed');
  const stateBurned = document.getElementById('state-burned');

  const revealBtn = document.getElementById('reveal-btn');

  const secretTextBox = document.getElementById('secret-text-box');
  const secretTextContent = document.getElementById('secret-text-content');
  const copyTextBtn = document.getElementById('copy-text-btn');

  const secretFileBox = document.getElementById('secret-file-box');
  const fileNameDisplay = document.getElementById('file-name-display');
  const fileSizeDisplay = document.getElementById('file-size-display');
  const downloadFileBtn = document.getElementById('download-file-btn');

  const testAgainBtn = document.getElementById('test-again-btn');

  let revealedFilePayload = null;

  // Extract token from URL path /secret/<token>
  const pathParts = window.location.pathname.split('/');
  const token = pathParts[pathParts.length - 1];

  if (!token || token.length !== 64) {
    showAshesBurnedState();
    return;
  }

  // State 1 -> Click Reveal Button Action
  revealBtn.addEventListener('click', async () => {
    revealBtn.disabled = true;
    revealBtn.innerHTML = '<span>⏳ Decrypting & Burning...</span>';

    try {
      const response = await fetch(`/api/secrets/${token}`);
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        const payload = data.data;
        stateLanding.classList.add('hidden');
        stateRevealed.classList.remove('hidden');

        // Render Secret Text (if any)
        if (payload.secret) {
          secretTextContent.textContent = payload.secret;
          secretTextBox.classList.remove('hidden');
        }

        // Render File Box (if any)
        if (payload.file) {
          revealedFilePayload = payload.file;
          fileNameDisplay.textContent = payload.file.originalname;
          fileSizeDisplay.textContent = formatBytes(payload.file.size);
          secretFileBox.classList.remove('hidden');
        }
      } else {
        // Token was already burned or not found
        showAshesBurnedState();
      }
    } catch (err) {
      console.error(err);
      showAshesBurnedState();
    }
  });

  // Copy Secret Text Action
  copyTextBtn.addEventListener('click', () => {
    const textToCopy = secretTextContent.textContent;
    navigator.clipboard.writeText(textToCopy);
    const origText = copyTextBtn.textContent;
    copyTextBtn.textContent = 'Copied! ✅';
    setTimeout(() => { copyTextBtn.textContent = origText; }, 2000);
  });

  // Manual File Download Action (Recipient choice!)
  downloadFileBtn.addEventListener('click', () => {
    if (!revealedFilePayload) return;

    // Decode base64 file data string to binary Blob for browser download
    const byteCharacters = atob(revealedFilePayload.data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: revealedFilePayload.mimetype });

    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = revealedFilePayload.originalname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);
  });

  // Test opening link again (Demonstrates the 404 Burned Page!)
  testAgainBtn.addEventListener('click', async () => {
    stateRevealed.classList.add('hidden');
    showAshesBurnedState();
  });

  function showAshesBurnedState() {
    stateLanding.classList.add('hidden');
    stateRevealed.classList.add('hidden');
    stateBurned.classList.remove('hidden');
    initAshesCanvas();
  }

  function initAshesCanvas() {
    const canvas = document.getElementById('ashes-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const width = canvas.width = canvas.parentElement.clientWidth || 500;
    const height = canvas.height = canvas.parentElement.clientHeight || 300;

    const particles = [];
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * width,
        y: height + Math.random() * 20,
        radius: Math.random() * 3 + 1,
        color: Math.random() > 0.5 ? 'rgba(255, 85, 0, ' : 'rgba(156, 163, 175, ',
        opacity: Math.random() * 0.7 + 0.3,
        speedY: Math.random() * 1.5 + 0.5,
        speedX: (Math.random() - 0.5) * 0.8,
      });
    }

    function animate() {
      ctx.clearRect(0, 0, width, height);

      particles.forEach(p => {
        p.y -= p.speedY;
        p.x += p.speedX;
        p.opacity -= 0.003;

        if (p.opacity <= 0 || p.y <= 0) {
          p.y = height + 10;
          p.x = Math.random() * width;
          p.opacity = Math.random() * 0.7 + 0.3;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.opacity + ')';
        ctx.fill();
      });

      requestAnimationFrame(animate);
    }

    animate();
  }

  function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
});
