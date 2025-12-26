const API_URL_IMAGE = 'https://clasificacionimagenesfpgc-prediction.cognitiveservices.azure.com/customvision/v3.0/Prediction/737c912f-8e6d-47bb-ae8e-40d637515d79/classify/iterations/Iteration2/image';
const API_URL_URL = 'https://clasificacionimagenesfpgc-prediction.cognitiveservices.azure.com/customvision/v3.0/Prediction/737c912f-8e6d-47bb-ae8e-40d637515d79/classify/iterations/Iteration2/url';
const API_KEY = '1ldjcwIEhsLoyiLBmGefIsxQLLXamrRiGpo05L9UArDzaDOE1UnJJQQJ99BLACYeBjFXJ3w3AAAIACOGVTHm';

const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const urlInput = document.getElementById('urlInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const clearBtn = document.getElementById('clearBtn');
const previewContainer = document.getElementById('previewContainer');
const previewImage = document.getElementById('previewImage');
const resultsContainer = document.getElementById('resultsContainer');
const resultsContent = document.getElementById('resultsContent');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');

let currentFile = null;
let currentUrl = null;

uploadArea.addEventListener('click', () => fileInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
        handleFile(files[0]);
    }
});

fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        handleFile(e.target.files[0]);
    }
});

urlInput.addEventListener('input', (e) => {
    currentUrl = e.target.value.trim();
    currentFile = null;
    if (currentUrl) {
        analyzeBtn.disabled = false;
        previewImage.src = currentUrl;
        previewContainer.classList.add('show');
    } else {
        analyzeBtn.disabled = true;
        previewContainer.classList.remove('show');
    }
    hideResults();
});

function handleFile(file) {
    currentFile = file;
    currentUrl = null;
    urlInput.value = '';
    analyzeBtn.disabled = false;

    const reader = new FileReader();
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        previewContainer.classList.add('show');
    };
    reader.readAsDataURL(file);
    hideResults();
}

analyzeBtn.addEventListener('click', async () => {
    hideError();
    hideResults();
    loading.classList.add('show');
    analyzeBtn.disabled = true;

    try {
        let response;

        if (currentUrl) {
            response = await fetch(API_URL_URL, {
                method: 'POST',
                headers: {
                    'Prediction-Key': API_KEY,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ Url: currentUrl })
            });
        } else if (currentFile) {
            const arrayBuffer = await currentFile.arrayBuffer();
            response = await fetch(API_URL_IMAGE, {
                method: 'POST',
                headers: {
                    'Prediction-Key': API_KEY,
                    'Content-Type': 'application/octet-stream'
                },
                body: arrayBuffer
            });
        }

        if (!response.ok) {
            const errorData = await response.text();
            console.error('Error response:', errorData);
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Respuesta de Azure:', data);
        displayResults(data.predictions);
    } catch (error) {
        console.error('Error completo:', error);
        showError('Error al analizar la imagen. Por favor, verifica la URL o el archivo e intenta nuevamente.');
        analyzeBtn.disabled = false;
    } finally {
        loading.classList.remove('show');
    }
});

clearBtn.addEventListener('click', () => {
    currentFile = null;
    currentUrl = null;
    fileInput.value = '';
    urlInput.value = '';
    analyzeBtn.disabled = true;
    previewContainer.classList.remove('show');
    hideResults();
    hideError();
});
function displayResults(predictions) {
    const sortedPredictions = predictions.sort((a, b) => b.probability - a.probability);
    const top = sortedPredictions[0];

    analyzeBtn.disabled = false;
    if (top.tagName.toLowerCase() === 'no_es_objeto') {
        resultsContent.innerHTML = `
            <div class="no-detection">
                <div class="no-detection-title">Objeto no reconocido</div>
                <p>
                    La imagen no corresponde a una laptop ni a un mouse.
                </p>
                <strong>Confianza:</strong> ${(top.probability * 100).toFixed(2)}%
            </div>
        `;
    } 
    else {
        const percentage = (top.probability * 100).toFixed(2);
        resultsContent.innerHTML = `
            <div class="result-card" style="border-left-width: 0.6rem;">
                <div class="result-header">
                    <div class="result-label">${top.tagName}</div>
                    <div class="result-probability">${percentage}%</div>
                </div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width:${percentage}%"></div>
                </div>
            </div>
        `;
    }

    resultsContainer.classList.add('show');
}


function hideResults() {
    resultsContainer.classList.remove('show');
    resultsContent.innerHTML = '';
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
}