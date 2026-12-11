import * as pdfjsLib from "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs";

const configuredApiBaseUrl = document.querySelector('meta[name="api-base-url"]')?.content.trim().replace(/\/+$/, "") ?? "";
const API_BASE_URL = ["localhost", "127.0.0.1"].includes(window.location.hostname) ? "" : configuredApiBaseUrl;
const MAX_FILE_BYTES = 12 * 1024 * 1024;
const MAX_TEXT_CHARACTERS = 80_000;

const elements = {
  fileInput: document.querySelector("#file-input"),
  dropzone: document.querySelector("#dropzone"),
  fileCard: document.querySelector("#file-card"),
  fileName: document.querySelector("#file-name"),
  fileStatus: document.querySelector("#file-status"),
  fileIcon: document.querySelector("#file-icon"),
  fileError: document.querySelector("#file-error"),
  removeFile: document.querySelector("#remove-file"),
  previewContent: document.querySelector("#preview-content"),
  characterCount: document.querySelector("#character-count"),
  analyzeButton: document.querySelector("#analyze-button"),
  clearButton: document.querySelector("#clear-button"),
  analysisState: document.querySelector("#analysis-state"),
  analysisLoading: document.querySelector("#analysis-loading"),
  analysisError: document.querySelector("#analysis-error"),
  analysisResults: document.querySelector("#analysis-results"),
  summaryText: document.querySelector("#summary-text"),
  ideasList: document.querySelector("#ideas-list"),
  keywordsList: document.querySelector("#keywords-list"),
  factsList: document.querySelector("#facts-list"),
  questionForm: document.querySelector("#question-form"),
  questionInput: document.querySelector("#question-input"),
  questionButton: document.querySelector("#question-button"),
  questionError: document.querySelector("#question-error"),
  answerBox: document.querySelector("#answer-box"),
  answerText: document.querySelector("#answer-text"),
  evidenceContainer: document.querySelector("#evidence-container"),
  evidenceList: document.querySelector("#evidence-list"),
  toast: document.querySelector("#toast"),
};

let documentText = "";
let toastTimer;

elements.fileInput.addEventListener("change", () => {
  const [file] = elements.fileInput.files;
  if (file) void loadFile(file);
});

elements.removeFile.addEventListener("click", clearDocument);
elements.clearButton.addEventListener("click", clearDocument);
elements.analyzeButton.addEventListener("click", analyzeDocument);
elements.questionForm.addEventListener("submit", submitQuestion);

elements.dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    elements.fileInput.click();
  }
});

for (const eventName of ["dragenter", "dragover"]) {
  elements.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.dropzone.classList.add("drag-over");
  });
}

for (const eventName of ["dragleave", "drop"]) {
  elements.dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    elements.dropzone.classList.remove("drag-over");
  });
}

elements.dropzone.addEventListener("drop", (event) => {
  const [file] = event.dataTransfer?.files ?? [];
  if (file) void loadFile(file);
});

async function loadFile(file) {
  resetResults();
  hideError(elements.fileError);
  elements.fileInput.value = "";

  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!["pdf", "txt"].includes(extension)) {
    showError(elements.fileError, "Formato no compatible. Selecciona un archivo PDF o TXT.");
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    showError(elements.fileError, "El archivo supera el límite de 12 MB.");
    return;
  }
  if (file.size === 0) {
    showError(elements.fileError, "El archivo está vacío.");
    return;
  }

  elements.fileCard.hidden = false;
  elements.fileName.textContent = file.name;
  elements.fileStatus.textContent = "Extrayendo texto…";
  elements.fileIcon.textContent = extension.toUpperCase();
  elements.fileIcon.classList.toggle("txt", extension === "txt");
  elements.analyzeButton.disabled = true;
  elements.clearButton.hidden = false;
  elements.previewContent.textContent = "";
  elements.characterCount.textContent = "Procesando…";

  try {
    const extracted = extension === "pdf" ? await extractPdfText(file) : await extractTxtText(file);
    documentText = extracted.trim();
    if (!documentText) {
      throw new Error("No se encontró texto procesable. Si es un PDF escaneado, primero necesitarás aplicar OCR.");
    }
    if (documentText.length > MAX_TEXT_CHARACTERS) {
      throw new Error("El documento supera el límite de 80 000 caracteres. Divide el archivo e inténtalo de nuevo.");
    }

    elements.fileStatus.textContent = "Texto listo para analizar";
    elements.previewContent.textContent = documentText.slice(0, 3600);
    if (documentText.length > 3600) {
      elements.previewContent.textContent += "\n\n… Vista previa recortada. El análisis incluye el documento completo.";
    }
    elements.characterCount.textContent = `${documentText.length.toLocaleString("es")} caracteres`;
    elements.analyzeButton.disabled = false;
    elements.questionInput.disabled = false;
    elements.questionButton.disabled = false;
  } catch (error) {
    documentText = "";
    elements.fileStatus.textContent = "No se pudo leer el documento";
    elements.characterCount.textContent = "Sin documento";
    showError(elements.fileError, error instanceof Error ? error.message : "No se pudo procesar el archivo.");
    elements.previewContent.innerHTML = '<div class="preview-empty"><span class="preview-empty-icon" aria-hidden="true">⌁</span><span>El texto extraído aparecerá aquí.</span></div>';
  }
}

async function extractTxtText(file) {
  const text = await file.text();
  if (text.length > MAX_TEXT_CHARACTERS) {
    throw new Error("El documento supera el límite de 80 000 caracteres. Divide el archivo e inténtalo de nuevo.");
  }
  return text;
}

async function extractPdfText(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages = [];
  let totalCharacters = 0;

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items
      .filter((item) => "str" in item)
      .map((item) => item.str)
      .join(" ");
    totalCharacters += pageText.length;
    if (totalCharacters > MAX_TEXT_CHARACTERS) {
      throw new Error("El documento supera el límite de 80 000 caracteres. Divide el archivo e inténtalo de nuevo.");
    }
    if (pageText.trim()) pages.push(`[Página ${pageNumber}]\n${pageText}`);
  }

  return pages.join("\n\n");
}

async function analyzeDocument() {
  if (!documentText || elements.analyzeButton.disabled) return;

  setAnalyzing(true);
  hideError(elements.analysisError);
  elements.answerBox.hidden = true;
  hideError(elements.questionError);

  try {
    const result = await postJson("/api/analyze", { text: documentText });
    renderAnalysis(result);
  } catch (error) {
    elements.analysisError.textContent = error instanceof Error ? error.message : "No se pudo analizar el documento.";
    elements.analysisError.hidden = false;
  } finally {
    setAnalyzing(false);
  }
}

async function submitQuestion(event) {
  event.preventDefault();
  const question = elements.questionInput.value.trim();
  if (!documentText || !question || elements.questionButton.disabled) return;

  elements.questionButton.disabled = true;
  elements.questionInput.disabled = true;
  elements.questionButton.setAttribute("aria-label", "Buscando respuesta");
  elements.answerBox.hidden = true;
  hideError(elements.questionError);

  try {
    const result = await postJson("/api/ask", { text: documentText, question });
    if (typeof result.answer !== "string" || !result.answer.trim()) {
      throw new Error("El servicio devolvió una respuesta vacía. Inténtalo de nuevo.");
    }
    elements.answerText.textContent = result.answer;
    renderEvidence(result.evidence);
    elements.answerBox.hidden = false;
  } catch (error) {
    showError(elements.questionError, error instanceof Error ? error.message : "No se pudo obtener una respuesta.");
  } finally {
    elements.questionButton.disabled = false;
    elements.questionInput.disabled = false;
    elements.questionButton.setAttribute("aria-label", "Enviar pregunta");
    elements.questionInput.focus();
  }
}

async function postJson(url, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error("No se pudo conectar con el servidor. Comprueba que la aplicación esté en ejecución.");
  }

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(typeof result?.error === "string" ? result.error : `Error del servidor (${response.status}).`);
  }
  if (!result || typeof result !== "object") {
    throw new Error("El servidor devolvió una respuesta no válida.");
  }
  return result;
}

function renderAnalysis(result) {
  if (typeof result.summary !== "string" || !Array.isArray(result.mainIdeas)
    || !Array.isArray(result.keywords) || !Array.isArray(result.relevantData)) {
    throw new Error("El servicio devolvió un análisis con un formato no válido. Inténtalo de nuevo.");
  }

  elements.summaryText.textContent = result.summary;
  renderList(elements.ideasList, result.mainIdeas);
  renderKeywords(result.keywords);
  renderFacts(result.relevantData);
  elements.analysisState.hidden = true;
  elements.analysisResults.hidden = false;
}

function renderList(container, values) {
  container.replaceChildren();
  for (const value of values.filter((item) => typeof item === "string" && item.trim()).slice(0, 10)) {
    const item = document.createElement("li");
    item.textContent = value;
    container.append(item);
  }
}

function renderKeywords(values) {
  elements.keywordsList.replaceChildren();
  for (const value of values.filter((item) => typeof item === "string" && item.trim()).slice(0, 15)) {
    const keyword = document.createElement("span");
    keyword.className = "keyword";
    keyword.textContent = value;
    elements.keywordsList.append(keyword);
  }
}

function renderFacts(values) {
  elements.factsList.replaceChildren();
  for (const fact of values.slice(0, 12)) {
    if (!fact || typeof fact.type !== "string" || typeof fact.value !== "string") continue;
    const item = document.createElement("li");
    const type = document.createElement("span");
    type.className = "fact-type";
    type.textContent = fact.type;
    item.append(type, document.createTextNode(fact.value));
    elements.factsList.append(item);
  }
}

function renderEvidence(values) {
  const evidence = Array.isArray(values)
    ? values.filter((item) => typeof item === "string" && item.trim()).slice(0, 5)
    : [];
  renderList(elements.evidenceList, evidence);
  elements.evidenceContainer.hidden = evidence.length === 0;
}

function setAnalyzing(isAnalyzing) {
  elements.analyzeButton.disabled = isAnalyzing || !documentText;
  elements.analysisLoading.hidden = !isAnalyzing;
  if (isAnalyzing) {
    elements.analysisState.hidden = true;
    elements.analysisResults.hidden = true;
    return;
  }
  elements.analysisState.hidden = !elements.analysisResults.hidden || !elements.analysisError.hidden;
}

function resetResults() {
  elements.analysisState.hidden = false;
  elements.analysisLoading.hidden = true;
  elements.analysisError.hidden = true;
  elements.analysisResults.hidden = true;
  elements.answerBox.hidden = true;
  elements.questionInput.value = "";
  elements.questionInput.disabled = true;
  elements.questionButton.disabled = true;
  elements.clearButton.hidden = true;
  elements.analyzeButton.disabled = true;
  elements.previewContent.innerHTML = '<div class="preview-empty"><span class="preview-empty-icon" aria-hidden="true">⌁</span><span>El texto extraído aparecerá aquí.</span></div>';
  elements.characterCount.textContent = "Sin documento";
  elements.fileCard.hidden = true;
  hideError(elements.fileError);
  hideError(elements.questionError);
  documentText = "";
}

function clearDocument() {
  resetResults();
  elements.fileInput.value = "";
}

function showError(element, message) {
  element.textContent = message;
  element.hidden = false;
}

function hideError(element) {
  element.hidden = true;
  element.textContent = "";
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    elements.toast.hidden = true;
  }, 3500);
}

window.addEventListener("error", (event) => {
  if (event.message) showToast("Ocurrió un error inesperado. Intenta de nuevo.");
});
