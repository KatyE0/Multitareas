 // Navegación SPA: se muestra una sección a la vez.

// El temporizador se ejecuta en este archivo, fuera de las vistas,

// así que cambiar de sección NO lo pausa ni lo reinicia.

//Nevagacion 
const navButtons = document.querySelectorAll(".nav-button");
const views = document.querySelectorAll(".view");
const pageTitle = document.getElementById("page-title");

const viewTitles = {
  tasks: "Lista de pendientes",
  pomodoro: "Pomodoro",
  weather: "Clima",
  music: "Música"
};

navButtons.forEach(button => {
  button.addEventListener("click", () => {
    const selectedView = button.dataset.view;
    navButtons.forEach(item => item.classList.toggle("active", item === button));
    views.forEach(view => {
      const isSelected = view.id === `view-${selectedView}`;
      view.hidden = !isSelected;
      view.classList.toggle("active", isSelected);
    });
    pageTitle.textContent = viewTitles[selectedView];
  });
});



// -------------------- TAREAS: CRUD contra Flask --------------------
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskList = document.getElementById("task-list");
const pendingCount = document.getElementById("pending-count");
const taskTotal = document.getElementById("task-total");
const showAllButton = document.getElementById("show-all");
let tasks = [];
let showCompleted = true;

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.error || "Ocurrió un error.");
  return data;
}

function updateTaskSummary() {
  const pending = tasks.filter(task => !task.completed).length;
  pendingCount.textContent = pending;
  taskTotal.textContent = `${tasks.length} ${tasks.length === 1 ? "TAREA" : "TAREAS"}`;
  showAllButton.textContent = showCompleted ? "Ocultar completadas" : "Mostrar todas";
}

function renderTasks() {
  taskList.innerHTML = "";
  const visibleTasks = showCompleted ? tasks : tasks.filter(task => !task.completed);

  if (visibleTasks.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = tasks.length ? "No hay tareas pendientes. ¡Buen trabajo! ♡" : "Aún no tienes tareas. Agrega la primera ✧";
    taskList.append(empty);
    updateTaskSummary();
    return;
  }

  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", "Marcar como terminada");
    checkbox.addEventListener("change", async () => {
      try {
        await api(`/api/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({ completed: checkbox.checked })
        });
        await loadTasks();
      } catch (error) { alert(error.message); }
    });

    const title = document.createElement("span");
    title.className = "task-title";
    title.textContent = task.title;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.className = "icon-button";
    editButton.type = "button";
    editButton.textContent = "✎";
    editButton.title = "Editar tarea";
    editButton.setAttribute("aria-label", `Editar ${task.title}`);
    editButton.addEventListener("click", async () => {
      const editedTitle = prompt("Edita tu tarea:", task.title);
      if (editedTitle === null) return;
      if (!editedTitle.trim()) { alert("La tarea no puede estar vacía."); return; }
      try {
        await api(`/api/tasks/${task.id}`, {
          method: "PATCH",
          body: JSON.stringify({ title: editedTitle.trim() })
        });
        await loadTasks();
      } catch (error) { alert(error.message); }
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "icon-button delete";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.title = "Eliminar tarea";
    deleteButton.setAttribute("aria-label", `Eliminar ${task.title}`);
    deleteButton.addEventListener("click", async () => {
      if (!confirm(`¿Eliminar "${task.title}"?`)) return;
      try {
        await api(`/api/tasks/${task.id}`, { method: "DELETE" });
        await loadTasks();
      } catch (error) { alert(error.message); }
    });

    actions.append(editButton, deleteButton);
    item.append(checkbox, title, actions);
    taskList.append(item);
  });
  updateTaskSummary();
}

async function loadTasks() {
  try {
    tasks = await api("/api/tasks");
    renderTasks();
    document.getElementById("connection-status").textContent = "Conectado a Flask · SQLite";
  } catch (error) {
    taskList.innerHTML = '<p class="empty-state">No se pudo conectar con el servidor. Inicia la aplicación desde Flask.</p>';
    document.getElementById("connection-status").textContent = "Sin conexión";
  }
}

taskForm.addEventListener("submit", async event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;
  try {
    await api("/api/tasks", { method: "POST", body: JSON.stringify({ title }) });
    taskInput.value = "";
    await loadTasks();
    taskInput.focus();
  } catch (error) { alert(error.message); }
});

showAllButton.addEventListener("click", () => {
  showCompleted = !showCompleted;
  renderTasks();
});

loadTasks();




// -------------------- POMODORO --------------------
// El temporizador es independiente de la navegación entre vistas.
// Se guarda el instante final, no solo el contador: así sigue avanzando
// aunque el usuario cambie de sección o minimice la pestaña.
const timerDisplay = document.getElementById("timer-display");
const timerModeLabel = document.getElementById("timer-mode-label");
const timerHint = document.getElementById("timer-hint");
const timerRing = document.getElementById("timer-ring");
const timerState = document.getElementById("timer-state");
const timerToggle = document.getElementById("timer-toggle");
const timerReset = document.getElementById("timer-reset");
const modeButtons = document.querySelectorAll(".mode-button");
const customMinutes = document.getElementById("custom-minutes");

const timerModes = {
  focus: { label: "ENFOQUE", hint: "respira y concéntrate" },
  short: { label: "DESCANSO", hint: "estira un poquito" },
  long: { label: "PAUSA LARGA", hint: "desconecta un momento" },
  custom: { label: "PERSONALIZADO", hint: "a tu propio ritmo" }
};
let timerStateData = {
  duration: 25 * 60,
  remaining: 25 * 60,
  endAt: null,
  running: false,
  mode: "focus"
};
let timerInterval = null;

function saveTimer() {
  localStorage.setItem("studyTimerState", JSON.stringify(timerStateData));
}
function restoreTimer() {
  try {
    const saved = JSON.parse(localStorage.getItem("studyTimerState"));
    if (saved && Number.isFinite(saved.duration)) {
      timerStateData = { ...timerStateData, ...saved };
      if (timerStateData.running && timerStateData.endAt) {
        timerStateData.remaining = Math.max(0, Math.ceil((timerStateData.endAt - Date.now()) / 1000));
        if (timerStateData.remaining === 0) {
          timerStateData.running = false;
          timerStateData.endAt = null;
        }
      }
    }
  } catch { /* Si no hay estado guardado, se usan los valores iniciales. */ }
}
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}
function renderTimer() {
  if (timerStateData.running && timerStateData.endAt) {
    timerStateData.remaining = Math.max(0, Math.ceil((timerStateData.endAt - Date.now()) / 1000));
  }
  timerDisplay.textContent = formatTime(timerStateData.remaining);
  timerModeLabel.textContent = timerModes[timerStateData.mode]?.label || "PERSONALIZADO";
  timerHint.textContent = timerModes[timerStateData.mode]?.hint || "a tu propio ritmo";
  const elapsed = timerStateData.duration - timerStateData.remaining;
  const degrees = timerStateData.duration ? (elapsed / timerStateData.duration) * 360 : 0;
  timerRing.style.background = `conic-gradient(var(--color-primary) ${degrees}deg, #f4eaf0 ${degrees}deg)`;
  timerToggle.textContent = timerStateData.running ? "Pausar" : (timerStateData.remaining === 0 ? "Terminado" : "Iniciar");
  timerState.textContent = timerStateData.running ? "Sesión en curso..." : (timerStateData.remaining === 0 ? "¡Tiempo terminado! ♡" : "Listo para comenzar");
  modeButtons.forEach(button => button.classList.toggle("selected", button.dataset.mode === timerStateData.mode));
}
function stopTimerInterval() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = null;
}
function tickTimer() {
  renderTimer();
  if (timerStateData.remaining <= 0) {
    timerStateData.remaining = 0;
    timerStateData.running = false;
    timerStateData.endAt = null;
    stopTimerInterval();
    saveTimer();
    renderTimer();
    timerState.textContent = "¡Tiempo terminado! Tómate un respiro ♡";
    return;
  }
  saveTimer();
}
function startTimerInterval() {
  stopTimerInterval();
  timerInterval = setInterval(tickTimer, 250);
}
function setTimer(minutes, mode = "custom") {
  stopTimerInterval();
  const seconds = Math.max(60, Math.min(180 * 60, Math.round(minutes * 60)));
  timerStateData = { duration: seconds, remaining: seconds, endAt: null, running: false, mode };
  saveTimer();
  renderTimer();
}
modeButtons.forEach(button => button.addEventListener("click", () => {
  setTimer(Number(button.dataset.minutes), button.dataset.mode);
}));
document.getElementById("apply-custom").addEventListener("click", () => {
  const minutes = Number(customMinutes.value);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
    alert("Elige un tiempo entre 1 y 180 minutos.");
    return;
  }
  setTimer(minutes, "custom");
});
timerToggle.addEventListener("click", () => {
  if (timerStateData.running) {
    timerStateData.remaining = Math.max(0, Math.ceil((timerStateData.endAt - Date.now()) / 1000));
    timerStateData.running = false;
    timerStateData.endAt = null;
    stopTimerInterval();
    saveTimer();
    renderTimer();
    return;
  }
  if (timerStateData.remaining <= 0) return;
  timerStateData.running = true;
  timerStateData.endAt = Date.now() + timerStateData.remaining * 1000;
  saveTimer();
  startTimerInterval();
  renderTimer();
});
timerReset.addEventListener("click", () => {
  stopTimerInterval();
  timerStateData.remaining = timerStateData.duration;
  timerStateData.running = false;
  timerStateData.endAt = null;
  saveTimer();
  renderTimer();
});

restoreTimer();
renderTimer();
if (timerStateData.running) startTimerInterval();

// -------------------- MÚSICA LOCAL --------------------
const audio = document.getElementById("lofi-audio");
const musicToggle = document.getElementById("music-toggle");
const musicStatus = document.getElementById("music-status");
musicToggle.addEventListener("click", async () => {
  if (audio.paused) {
    try {
      await audio.play();
      musicToggle.textContent = "Ⅱ";
      musicToggle.setAttribute("aria-label", "Pausar");
      musicStatus.textContent = "REPRODUCIENDO";
    } catch {
      musicStatus.textContent = "AGREGA static/audio/lofi.mp3";
    }
  } else {
    audio.pause();
    musicToggle.textContent = "▶";
    musicToggle.setAttribute("aria-label", "Reproducir");
    musicStatus.textContent = "EN PAUSA";
  }
});
audio.addEventListener("ended", () => {
  musicToggle.textContent = "▶";
  musicStatus.textContent = "EN PAUSA";
});
