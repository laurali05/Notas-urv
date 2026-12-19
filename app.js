// =========================================================
// Configuración de Supabase
// =========================================================
const SUPABASE_URL = "https://suuqmynpnjfdiabmjrlz.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN1dXFteW5wbmpmZGlhYm1qcmx6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MTgzMTgsImV4cCI6MjExMTA5NDMxOH0.3g9WrOWu6F-rN-p7cbYQZcgJrDgxgCkSkezX-RbpiPE";
const ROW_ID = "laura_2026_27";

let sbClient = null;
if (SUPABASE_URL && SUPABASE_KEY && window.supabase) {
  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

function standardEval(subject, scores, opts) {
  let currentPoints = 0;
  let filledWeight = 0;
  const failedItems = [];
  const pendingItems = [];

  subject.items.forEach(item => {
    const val = scores[item.id];
    if (val !== null) {
      currentPoints += val * (item.weight / 100);
      filledWeight += item.weight;
      if (item.min > 0 && val < item.min) {
        failedItems.push(item.id);
      }
    } else {
      pendingItems.push(item);
    }
  });

  const allFilled = filledWeight === 100;
  const remainingWeight = 100 - filledWeight;
  const maxPossible = currentPoints + (remainingWeight / 100) * 10;

  if (failedItems.length > 0) {
    const failedNames = failedItems
      .map(id => subject.items.find(i => i.id === id).name)
      .join(", ");
    const capped = opts.capIfMinFailed !== null ? Math.min(currentPoints, opts.capIfMinFailed) : currentPoints;
    return {
      finalGrade: capped,
      status: "fail",
      badge: "2ª Convocatoria",
      convType: "second",
      convBanner: `⚠️ Hay que ir a 2ª convocatoria. No llegas al mínimo en: ${failedNames}.`,
      message: `${opts.capIfMinFailed !== null ? `Nota tope en acta: ${opts.capIfMinFailed}. ` : ""}${subject.secondConvInfo}`,
      failedItems
    };
  }

  if (!allFilled && maxPossible < 5) {
    return {
      finalGrade: currentPoints,
      status: "fail",
      badge: "2ª Convocatoria",
      convType: "second",
      convBanner: `⚠️ Hay que ir a 2ª convocatoria. Aunque saques un 10 en lo que falta, la nota máxima sería ${maxPossible.toFixed(2)}.`,
      message: subject.secondConvInfo,
      failedItems: []
    };
  }

  if (!allFilled) {
    const neededPoints = 5 - currentPoints;
    const neededAvg = neededPoints <= 0 ? 0 : (neededPoints / remainingWeight) * 100;
    const pendingMinItems = pendingItems.filter(i => i.min > 0);

    let msg = "";
    if (pendingItems.length === 1) {
      const onlyItem = pendingItems[0];
      const exactNeeded = Math.max(onlyItem.min, neededAvg);
      msg = `Para aprobar necesitas sacar al menos un ${exactNeeded.toFixed(2)} en ${onlyItem.name}.`;
    } else {
      if (neededPoints <= 0) {
        msg = "Ya tienes los 5.00 pts acumulados. ";
      } else {
        msg = `Para llegar al 5.00 necesitas una media de ${neededAvg.toFixed(2)} en el ${remainingWeight}% restante. `;
      }
      if (pendingMinItems.length > 0) {
        const minList = pendingMinItems.map(i => `${i.name} (≥ ${i.min})`).join(", ");
        msg += `Recuerda cumplir los mínimos en: ${minList}.`;
      }
    }

    return {
      finalGrade: currentPoints,
      status: "pending",
      badge: "1ª Conv. viable",
      convType: "viable",
      convBanner: "✅ Todavía se puede aprobar en 1ª convocatoria.",
      message: msg,
      failedItems: []
    };
  }

  const passed = currentPoints >= 5;
  return {
    finalGrade: currentPoints,
    status: passed ? "pass" : "fail",
    badge: passed ? "Aprobada (1ª Conv.)" : "2ª Convocatoria",
    convType: passed ? "passed" : "second",
    convBanner: passed
      ? "🎉 ¡Asignatura aprobada en 1ª convocatoria!"
      : "⚠️ Hay que ir a 2ª convocatoria (media ponderada < 5.0).",
    message: passed
      ? (currentPoints >= 9 ? "¡Excelente! Candidata a Matrícula de Honor." : "Asignatura superada.")
      : subject.secondConvInfo,
    failedItems: []
  };
}

const STORAGE_KEY = "urv_geb_grades_2026_27_v3";
let savedGrades = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
let syncTimer = null;

function setSyncBadge(text, isCloud = false) {
  const el = document.getElementById("sync-badge");
  el.textContent = text;
  el.style.background = isCloud ? "var(--green-soft)" : "var(--primary-soft)";
  el.style.color = isCloud ? "#065f46" : "var(--primary)";
}

async function loadFromCloud() {
  if (!sbClient) return;
  setSyncBadge("Sincronizando con la nube...", true);
  const { data, error } = await sbClient
    .from("notas_urv")
    .select("datos")
    .eq("id", ROW_ID)
    .single();

  if (!error && data && data.datos) {
    if (Object.keys(data.datos).length > 0) {
      savedGrades = data.datos;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedGrades));
    } else if (Object.keys(savedGrades).length > 0) {
      await pushToCloud();
    }
    setSyncBadge("☁️ Sincronizado en la nube (PC / iPad / Móvil)", true);
    renderAll();
  } else {
    setSyncBadge("⚠️ Error de conexión con Supabase (usando copia local)", false);
  }
}

async function pushToCloud() {
  if (!sbClient) return;
  setSyncBadge("Guardando en la nube...", true);
  const { error } = await sbClient
    .from("notas_urv")
    .upsert({ id: ROW_ID, datos: savedGrades, updated_at: new Date().toISOString() });
  if (!error) {
    setSyncBadge("☁️ Guardado y sincronizado en todos tus dispositivos", true);
  }
}

function saveGrades() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(savedGrades));
  if (sbClient) {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(pushToCloud, 600);
  }
}

function exportBackup() {
  const code = btoa(JSON.stringify(savedGrades));
  navigator.clipboard.writeText(code).then(() => {
    alert("¡Código de notas copiado! Pégalo en tu móvil pulsando 'Pegar notas'.");
  }).catch(() => {
    prompt("Copia este código y pégalo en tu móvil:", code);
  });
}

function importBackup() {
  const code = prompt("Pega aquí el código de notas copiado desde tu otro dispositivo:");
  if (!code) return;
  try {
    const parsed = JSON.parse(atob(code.trim()));
    savedGrades = parsed;
    saveGrades();
    renderAll();
    alert("¡Notas cargadas correctamente!");
  } catch (e) {
    alert("El código pegado no es válido.");
  }
}

function onGradeInput(subjectId, itemId, value) {
  if (!savedGrades[subjectId]) savedGrades[subjectId] = {};
  if (value === "" || value === null) {
    delete savedGrades[subjectId][itemId];
  } else {
    let num = parseFloat(value);
    if (isNaN(num)) return;
    if (num < 0) num = 0;
    if (num > 10) num = 10;
    savedGrades[subjectId][itemId] = num;
  }
  saveGrades();
  updateSubjectCard(subjectId);
  updateGlobalSummary();
}

function resetAll() {
  if (!confirm("¿Seguro que quieres borrar todas las notas introducidas?")) return;
  savedGrades = {};
  saveGrades();
  renderAll();
}

function getScoresForSubject(subject) {
  const subData = savedGrades[subject.id] || {};
  const scores = {};
  subject.items.forEach(item => {
    scores[item.id] = subData[item.id] !== undefined ? subData[item.id] : null;
  });
  return scores;
}

function updateSubjectCard(subjectId) {
  const subject = SUBJECTS.find(s => s.id === subjectId);
  const scores = getScoresForSubject(subject);
  const res = subject.evaluate(scores);

  const cardEl = document.getElementById(`card-${subject.id}`);
  cardEl.classList.remove("card-second-conv", "card-passed");
  if (res.convType === "second") cardEl.classList.add("card-second-conv");
  if (res.convType === "passed") cardEl.classList.add("card-passed");

  const badgeEl = document.getElementById(`badge-${subject.id}`);
  badgeEl.textContent = res.badge;
  badgeEl.className = `badge badge-${res.status}`;

  const scoreEl = document.getElementById(`score-${subject.id}`);
  scoreEl.textContent = res.finalGrade !== null ? res.finalGrade.toFixed(2) : "—";
  scoreEl.style.color =
    res.status === "pass" ? "var(--green)" :
    res.status === "fail" ? "var(--red)" : "var(--text)";

  const bannerEl = document.getElementById(`banner-${subject.id}`);
  bannerEl.textContent = res.convBanner;
  bannerEl.className = `conv-banner ${res.convType}`;

  const msgEl = document.getElementById(`msg-${subject.id}`);
  msgEl.textContent = res.message;

  subject.items.forEach(item => {
    const row = document.getElementById(`row-${subject.id}-${item.id}`);
    if (res.failedItems.includes(item.id)) {
      row.classList.add("error-min");
    } else {
      row.classList.remove("error-min");
    }
  });
}

function updateGlobalSummary() {
  let totalEctsEvaluated = 0;
  let weightedSum = 0;
  let passedCount = 0;
  let secondCount = 0;

  SUBJECTS.forEach(sub => {
    const scores = getScoresForSubject(sub);
    const hasAny = Object.values(scores).some(v => v !== null);
    const res = sub.evaluate(scores);
    if (res.status === "pass") passedCount++;
    if (res.convType === "second") secondCount++;
    if (hasAny && res.finalGrade !== null) {
      weightedSum += res.finalGrade * sub.ects;
      totalEctsEvaluated += sub.ects;
    }
  });

  document.getElementById("passed-count").textContent = `${passedCount} / ${SUBJECTS.length}`;
  document.getElementById("second-count").textContent = `${secondCount}`;
  document.getElementById("global-avg").textContent =
    totalEctsEvaluated > 0 ? (weightedSum / totalEctsEvaluated).toFixed(2) : "—";
}

function renderAll() {
  const grid = document.getElementById("subjects-grid");
  grid.innerHTML = "";

  SUBJECTS.forEach(sub => {
    const subData = savedGrades[sub.id] || {};
    const card = document.createElement("div");
    card.className = "card";
    card.id = `card-${sub.id}`;

    const itemsHtml = sub.items.map(item => {
      const val = subData[item.id] !== undefined ? subData[item.id] : "";
      return `
        <div class="item-row" id="row-${sub.id}-${item.id}">
          <div>
            <div class="item-name">${item.name}</div>
            <div class="item-sub">${item.hint}</div>
          </div>
          <span class="weight-tag">${item.weight}%</span>
          <input
            type="number"
            step="0.01"
            min="0"
            max="10"
            placeholder="0–10"
            value="${val}"
            oninput="onGradeInput('${sub.id}', '${item.id}', this.value)"
          />
        </div>
      `;
    }).join("");

    card.innerHTML = `
      <div>
        <div class="card-header">
          <div>
            <div class="card-title">${sub.name}</div>
            <div class="card-meta">${sub.ects} ECTS · ${sub.ruleNote}</div>
          </div>
          <span class="badge badge-pending" id="badge-${sub.id}">1ª Conv. viable</span>
        </div>
        <div class="items-list">
          ${itemsHtml}
        </div>
      </div>
      <div class="card-footer">
        <div class="grade-line">
          <span>Nota actual / acumulada:</span>
          <span class="final-score" id="score-${sub.id}">0.00</span>
        </div>
        <div class="conv-banner viable" id="banner-${sub.id}"></div>
        <div class="helper-text" id="msg-${sub.id}"></div>
      </div>
    `;

    grid.appendChild(card);
    updateSubjectCard(sub.id);
  });

  updateGlobalSummary();
}

renderAll();
loadFromCloud();