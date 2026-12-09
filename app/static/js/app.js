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



// -------------------- POMODORO --------------------

// ======================================
// POMODORO
// ======================================

document.addEventListener("DOMContentLoaded", () => {

    const timerDisplay = document.querySelector("#view-pomodoro .tiempo");

    const timerButtons = document.querySelectorAll(
        "#view-pomodoro .btn-accion"
    );

    const toggleButton = timerButtons[0];
    const shortBreakButton = timerButtons[1];
    const longBreakButton = timerButtons[2];

    // Formatear segundos a MM:SS
    function formatTime(seconds) {

        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
    }

    // Actualizar interfaz
    function updateInterface(data) {

        timerDisplay.textContent = formatTime(data.remaining);

        toggleButton.textContent = data.running
            ? "Pausar"
            : "Iniciar";

        // Marcar modalidad seleccionada
        shortBreakButton.classList.toggle(
            "selected",
            data.mode === "short"
        );

        longBreakButton.classList.toggle(
            "selected",
            data.mode === "long"
        );
    }

    // Consultar estado al servidor
    async function getTimerState() {

        try {

            const response = await fetch("/api/pomodoro");

            if (!response.ok) {
                throw new Error("Error al consultar el temporizador");
            }

            const data = await response.json();

            updateInterface(data);

        } catch (error) {
            console.error(error);
        }
    }

    // Iniciar o pausar
    toggleButton.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/toggle", {
                method: "POST"
            });

            const data = await response.json();

            updateInterface(data);

        } catch (error) {
            console.error("Error al iniciar el Pomodoro:", error);
        }

    });

    // Seleccionar descanso corto
    shortBreakButton.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/mode", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    mode: "short"
                })
            });

            const data = await response.json();

            updateInterface(data);

        } catch (error) {
            console.error(error);
        }

    });

    // Seleccionar descanso largo
    longBreakButton.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/mode", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    mode: "long"
                })
            });

            const data = await response.json();

            updateInterface(data);

        } catch (error) {
            console.error(error);
        }

    });

    // Consultar el estado cada segundo
    getTimerState();

    setInterval(getTimerState, 1000);

});



// -------------------- MÚSICA LOCAL --------------------
// const audio = document.getElementById("lofi-audio");
// const musicToggle = document.getElementById("music-toggle");
// const musicStatus = document.getElementById("music-status");
// musicToggle.addEventListener("click", async () => {
//   if (audio.paused) {
//     try {
//       await audio.play();
//       musicToggle.textContent = "Ⅱ";
//       musicToggle.setAttribute("aria-label", "Pausar");
//       musicStatus.textContent = "REPRODUCIENDO";
//     } catch {
//       musicStatus.textContent = "AGREGA static/audio/lofi.mp3";
//     }
//   } else {
//     audio.pause();
//     musicToggle.textContent = "▶";
//     musicToggle.setAttribute("aria-label", "Reproducir");
//     musicStatus.textContent = "EN PAUSA";
//   }
// });
// audio.addEventListener("ended", () => {
//   musicToggle.textContent = "▶";
//   musicStatus.textContent = "EN PAUSA";
// });
