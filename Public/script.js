// script.js
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const progressArea = document.getElementById('progressArea');
const resultsArea = document.getElementById('resultsArea');
const imageGrid = document.getElementById('imageGrid');
const errorMessage = document.getElementById('errorMessage');
const progressBar = document.getElementById('progressBar');
const progressText = document.getElementById('progressText');

let currentFolder = null;

// ====================== DRAG & DROP ======================
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('border-blue-500', 'bg-gray-900');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('border-blue-500', 'bg-gray-900');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('border-blue-500', 'bg-gray-900');

    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
        handleFile(file);
    } else {
        showError('Please drop a valid PDF file');
    }
});

// ====================== FILE INPUT ======================
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
});

// ====================== MAIN UPLOAD FUNCTION ======================
async function handleFile(file) {
    // Reset UI
    errorMessage.classList.add('hidden');
    resultsArea.classList.add('hidden');
    imageGrid.innerHTML = '';

    progressArea.classList.remove('hidden');
    progressBar.style.width = '0%';
    progressText.textContent = '0%';

    const formData = new FormData();
    formData.append('pdf', file);

    try {
        const response = await fetch('/extract', {
            method: 'POST',
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Extraction failed');
        }

        currentFolder = data.folder;
        showExtractedImages(data.images, data.folder);

    } catch (err) {
        console.error(err);
        showError(err.message || 'Something went wrong while extracting images');
    } finally {
        progressArea.classList.add('hidden');
    }
}

// ====================== DISPLAY IMAGES ======================
function showExtractedImages(images, folder) {
    if (images.length === 0) {
        showError("No images were found in this PDF.");
        return;
    }

    resultsArea.classList.remove('hidden');
    imageGrid.innerHTML = '';

    images.forEach((imageName, index) => {
        const imageUrl = `/extracted/${folder}/${imageName}`;

        const div = document.createElement('div');
        div.className = "bg-gray-900 rounded-2xl overflow-hidden border border-gray-800 hover:border-gray-600 transition group";

        div.innerHTML = `
      <div class="aspect-square relative">
        <img src="${imageUrl}" 
             class="w-full h-full object-contain bg-black p-2">
        <div class="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition">
          <button onclick="downloadSingle('${imageName}', '${folder}')" 
                  class="bg-black/70 hover:bg-blue-600 text-white p-2 rounded-lg">
            <i class="fas fa-download"></i>
          </button>
        </div>
      </div>
      <div class="p-3 text-xs text-gray-400 truncate">
        ${imageName}
      </div>
    `;

        imageGrid.appendChild(div);
    });
}

// ====================== DOWNLOAD FUNCTIONS ======================
function downloadSingle(imageName, folder) {
    const link = document.createElement('a');
    link.href = `/extracted/${folder}/${imageName}`;
    link.download = imageName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

async function downloadAll() {
    if (!currentFolder) return;

    const zip = new JSZip();
    const images = Array.from(imageGrid.getElementsByTagName('img'));

    const loadingText = document.createElement('div');
    loadingText.textContent = "Preparing ZIP...";
    loadingText.className = "text-center py-4 text-blue-400";
    resultsArea.appendChild(loadingText);

    for (let img of images) {
        const url = img.src;
        const filename = url.split('/').pop();

        try {
            const response = await fetch(url);
            const blob = await response.blob();
            zip.file(filename, blob);
        } catch (e) {
            console.error("Failed to add", filename);
        }
    }

    const content = await zip.generateAsync({ type: "blob" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(content);
    link.download = `extracted-images-${Date.now()}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Remove loading message
    loadingText.remove();
}

// ====================== ERROR HANDLING ======================
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    progressArea.classList.add('hidden');
}

// ====================== TAILWIND INITIALIZATION ======================
console.log('%cPDF Image Extractor Ready 🚀', 'color: #60a5fa; font-size: 16px; font-weight: bold');