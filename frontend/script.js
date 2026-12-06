const API_URL = "https://dyg5v4bd744t3sbm75ayosiq2a0flquq.lambda-url.eu-north-1.on.aws/";

const CLASS_META = {
  AnnualCrop:           { label: "Annual crop",           color: "#c3d84f" },
  Forest:               { label: "Forest",                color: "#39865b" },
  HerbaceousVegetation: { label: "Herbaceous vegetation", color: "#8eaf62" },
  Highway:              { label: "Highway",               color: "#8d9290" },
  Industrial:           { label: "Industrial",            color: "#ce8952" },
  Pasture:              { label: "Pasture",               color: "#d9bc70" },
  PermanentCrop:        { label: "Permanent crop",        color: "#a682b8" },
  Residential:          { label: "Residential",           color: "#d77f79" },
  River:                { label: "River",                 color: "#5a9bb2" },
  SeaLake:              { label: "Sea / lake",            color: "#3979a6" }
};

const input = document.getElementById("image-input");
const dropzone = document.getElementById("dropzone");
const chooseImageButton = document.getElementById("choose-image");
const preview = document.getElementById("file-preview");
const previewImage = document.getElementById("preview-image");
const fileName = document.getElementById("file-name");
const fileActions = document.getElementById("file-actions");
const classifyButton = document.getElementById("classify-button");
const replaceButton = document.getElementById("replace-button");
const removeButton = document.getElementById("remove-button");
const uploadFooter = document.getElementById("upload-footer");
const uploadStatus = document.getElementById("upload-status");
const resultsCard = document.getElementById("classification-results");
const resultImage = document.getElementById("result-image");
const resultBadge = document.getElementById("result-badge");
const predictionList = document.getElementById("prediction-list");
const techToggle = document.getElementById("tech-toggle");
const techPanel = document.getElementById("tech-panel");
const toast = document.getElementById("toast");

let currentObjectUrl = "";
let currentBase64 = "";
let toastTimer;
let loadSequence = 0;

function showMessage(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 4200);
}

function setUploadError(message) {
  uploadFooter.hidden = false;
  uploadStatus.style.color = "#ed8177";
  uploadStatus.textContent = message;
  showMessage(message);
}

function resetUploadStatus(message) {
  uploadStatus.style.color = "";
  uploadStatus.textContent = message;
}

function isSupportedImage(file) {
  const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
  const supportedExtensions = [".jpg", ".jpeg", ".png", ".webp"];
  const extension = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  return supportedTypes.includes(file.type)
    || (!file.type && supportedExtensions.includes(extension));
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function isLikelySatelliteTile(imgEl) {
  const w = imgEl.naturalWidth;
  const h = imgEl.naturalHeight;
  if (!w || !h) return true;

  // 1. صور الأقمار الصناعية تكون مربعة (1:1) — رفض صور الموبايل (3:4، 4:5، 16:9)
  const ratio = w / h;
  if (ratio < 0.90 || ratio > 1.12) {
    return false;
  }

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(imgEl, 0, 0, size, size);
  const data = ctx.getImageData(0, 0, size, size).data;

  const totalPixels = size * size;
  let pureWhiteOrBlack = 0;
  let skinOrWarmIndoor = 0;
  let exactFlatNeighbors = 0;
  let sharpGraphicEdges = 0;
  let neighborChecks = 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2];

      if ((r > 248 && g > 248 && b > 248) || (r < 8 && g < 8 && b < 8)) {
        pureWhiteOrBlack++;
      }

      // كشف لون البشرة والإضاءة الداخلية الدافئة بدون التأثير على أسطح المباني
      if (r > 105 && g > 50 && b > 25 && (r - g) > 18 && (g - b) > 15) {
        skinOrWarmIndoor++;
      }

      if (x + 1 < size) {
        const rIdx = idx + 4;
        const diff = Math.abs(r - data[rIdx]) + Math.abs(g - data[rIdx + 1]) + Math.abs(b - data[rIdx + 2]);
        if (diff === 0) exactFlatNeighbors++;
        if (diff > 180) sharpGraphicEdges++;
        neighborChecks++;
      }

      if (y + 1 < size) {
        const bIdx = idx + size * 4;
        const diff = Math.abs(r - data[bIdx]) + Math.abs(g - data[bIdx + 1]) + Math.abs(b - data[bIdx + 2]);
        if (diff === 0) exactFlatNeighbors++;
        if (diff > 180) sharpGraphicEdges++;
        neighborChecks++;
      }
    }
  }

  // 2. رفض اللوجوهات والرسومات الرقمية ذات الألوان المصمتة أو الحواف النصية الحادة
  if ((exactFlatNeighbors / neighborChecks) > 0.35) return false;
  if ((sharpGraphicEdges / neighborChecks) > 0.035) return false;
  if ((pureWhiteOrBlack / totalPixels) > 0.35) return false;

  // 3. رفض صور البورتريه والأجسام الداخلية
  if ((skinOrWarmIndoor / totalPixels) > 0.22) return false;

  return true;
}

async function loadImage(file) {
  if (!file) return;

  const sequence = ++loadSequence;
  if (!isSupportedImage(file)) {
    setUploadError("Unsupported file. Choose a JPG, PNG or WEBP image.");
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const image = new Image();
  const imageLoaded = new Promise((resolve, reject) => {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", () => reject(new Error("Image could not be decoded.")), { once: true });
  });
  image.src = objectUrl;

  try {
    await imageLoaded;
    currentBase64 = await fileToBase64(file);
  } catch {
    URL.revokeObjectURL(objectUrl);
    if (sequence === loadSequence) {
      setUploadError("This file could not be opened as an image. Try another file.");
    }
    return;
  }

  if (sequence !== loadSequence) {
    URL.revokeObjectURL(objectUrl);
    return;
  }

  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  currentObjectUrl = objectUrl;
  previewImage.src = objectUrl;
  preview.hidden = false;
  preview.setAttribute("aria-hidden", "false");
  chooseImageButton.hidden = true;
  fileName.textContent = file.name;
  fileActions.hidden = false;
  uploadFooter.hidden = false;
  resultsCard.hidden = true;
  document.querySelectorAll(".class-item").forEach(el => el.classList.remove("is-active"));
  resetUploadStatus("Tile ready. Click 'Classify tile' to run inference on AWS SageMaker.");
  showMessage("Image loaded and ready to classify.");
}

async function classifyCurrentImage() {
  if (!currentBase64) return;

  classifyButton.disabled = true;
  classifyButton.textContent = "Analyzing...";
  resetUploadStatus("Verifying and sending satellite tile to AWS SageMaker...");

  try {
    if (!isLikelySatelliteTile(previewImage)) {
      resultsCard.hidden = true;
      document.querySelectorAll(".class-item").forEach(el => el.classList.remove("is-active"));
      setUploadError("Not a satellite image. Please upload a satellite image.");
      return;
    }

    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ image: currentBase64 })
    });
    const data = await res.json();
    if (!res.ok || data.error) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }

    if (data.confidence < 45) {
      resultsCard.hidden = true;
      document.querySelectorAll(".class-item").forEach(el => el.classList.remove("is-active"));
      setUploadError("Not a satellite image. Please upload a satellite image.");
      return;
    }

    const topMeta = CLASS_META[data.prediction] || { label: data.prediction, color: "#a9c84b" };

    resultImage.src = currentObjectUrl;
    resultImage.hidden = false;
    resultBadge.textContent = `${topMeta.label} · ${data.confidence}%`;
    resultBadge.style.setProperty("--swatch", topMeta.color);
    resultBadge.hidden = false;

    predictionList.innerHTML = data.top3.map((item, idx) => {
      const meta = CLASS_META[item.class] || { label: item.class, color: "#a9c84b" };
      return `
        <li class="prediction-item ${idx === 0 ? "is-top" : ""}">
          <div class="prediction-row">
            <span class="prediction-name">
              <i class="class-swatch" style="--swatch:${meta.color}"></i>
              ${meta.label}
            </span>
            <strong class="prediction-score">${item.confidence}%</strong>
          </div>
          <div class="prediction-bar">
            <div class="prediction-fill" style="width:${item.confidence}%; background:${meta.color};"></div>
          </div>
        </li>
      `;
    }).join("");

    document.querySelectorAll(".class-item").forEach(el => {
      el.classList.toggle("is-active", el.dataset.class === data.prediction);
    });

    resultsCard.hidden = false;
    resetUploadStatus(`Classified as ${topMeta.label} (${data.confidence}% confidence).`);
    showMessage(`Predicted: ${topMeta.label} (${data.confidence}%)`);
    resultsCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    setUploadError(`Classification failed: ${err.message}`);
  } finally {
    classifyButton.disabled = false;
    classifyButton.textContent = "Classify tile";
  }
}

techToggle.addEventListener("click", () => {
  const isOpen = !techPanel.hidden;
  techPanel.hidden = isOpen;
  techToggle.setAttribute("aria-expanded", String(!isOpen));
  techToggle.classList.toggle("is-active", !isOpen);
});

classifyButton.addEventListener("click", classifyCurrentImage);
chooseImageButton.addEventListener("click", () => input.click());
dropzone.addEventListener("click", event => {
  if (event.target === dropzone && !currentObjectUrl) input.click();
});
replaceButton.addEventListener("click", () => input.click());
input.addEventListener("change", async () => {
  const [file] = input.files;
  input.value = "";
  await loadImage(file);
});

for (const eventName of ["dragenter", "dragover"]) {
  dropzone.addEventListener(eventName, event => {
    event.preventDefault();
    dropzone.classList.add("is-dragging");
  });
}

dropzone.addEventListener("dragleave", event => {
  event.preventDefault();
  if (!dropzone.contains(event.relatedTarget)) {
    dropzone.classList.remove("is-dragging");
  }
});

dropzone.addEventListener("drop", event => {
  event.preventDefault();
  dropzone.classList.remove("is-dragging");
  const [file] = event.dataTransfer.files;
  if (!file) {
    setUploadError("No image was selected. Choose a JPG, PNG or WEBP image.");
    return;
  }
  loadImage(file);
});

removeButton.addEventListener("click", () => {
  loadSequence += 1;
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
  currentObjectUrl = "";
  currentBase64 = "";
  previewImage.removeAttribute("src");
  preview.hidden = true;
  preview.setAttribute("aria-hidden", "true");
  chooseImageButton.hidden = false;
  fileName.textContent = "";
  fileActions.hidden = true;
  uploadStatus.textContent = "";
  uploadFooter.hidden = true;
  resultsCard.hidden = true;
  document.querySelectorAll(".class-item").forEach(el => el.classList.remove("is-active"));
  showMessage("Image removed.");
  chooseImageButton.focus();
});

window.addEventListener("beforeunload", () => {
  if (currentObjectUrl) URL.revokeObjectURL(currentObjectUrl);
});