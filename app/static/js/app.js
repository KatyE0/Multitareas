
//--------------------  Nevagacion -------------------- 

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
    //Activar
    navButtons.forEach(item => item.classList.toggle("active", item === button));

    views.forEach(view => {
      const isSelected = view.id === `view-${selectedView}`;
      view.hidden = !isSelected;
      view.classList.toggle("active", isSelected);
    });

    pageTitle.textContent = viewTitles[selectedView];
  });
});



// -------------------- Podomoro --------------------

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

// MUSICA :3

// ----------------------------------
// REPRODUCTOR DE MÚSICA
// ----------------------------------

const musicSection = document.querySelector("#view-music");

if (musicSection) {

    const audioPlayer = document.querySelector("#audio-player");
    const musicTitle = document.querySelector(".music-titulo");

    const playButton = document.querySelector("#play-pause");
    const nextButton = document.querySelector("#next-track");
    const previousButton = document.querySelector("#prev-track");

    let songs = [];
    let currentIndex = 0;

    // Cargar biblioteca musical desde Flask
    async function loadMusic() {

        try {
            const response = await fetch("/api/music");

            if (!response.ok) {
                throw new Error("No se pudo cargar la biblioteca");
            }

            const data = await response.json();

            songs = data.songs;

            if (songs.length === 0) {
                musicTitle.textContent = "No hay canciones disponibles";
                return;
            }

            currentIndex = 0;
            loadSong(currentIndex);

        } catch (error) {
            console.error("Error al cargar música:", error);
            musicTitle.textContent = "Error al cargar la música";
        }
    }

    // Cargar una canción
    function loadSong(index) {

        if (!songs.length) return;

        currentIndex = index;

        const song = songs[currentIndex];

        audioPlayer.src = song.url;
        musicTitle.textContent = song.title;

        playButton.textContent = "▶";
    }

    // Reproducir o pausar
    async function togglePlayback() {

        if (!songs.length) return;

        if (audioPlayer.paused) {

            try {
                await audioPlayer.play();
                playButton.textContent = "Ⅱ";

            } catch (error) {
                console.error("No se pudo reproducir el audio:", error);
            }

        } else {

            audioPlayer.pause();
            playButton.textContent = "▶";
        }
    }

    // Cambiar canción
    async function changeSong(direction) {

        if (!songs.length) return;

        try {

            const response = await fetch("/api/music/navigate", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    direction: direction,
                    current_index: currentIndex
                })
            });

            if (!response.ok) {
                throw new Error("No se pudo cambiar la canción");
            }

            const data = await response.json();

            const wasPlaying = !audioPlayer.paused;

            currentIndex = data.index;

            loadSong(currentIndex);

            // Si ya estaba reproduciendo, continúa con la siguiente
            if (wasPlaying) {
                await audioPlayer.play();
                playButton.textContent = "Ⅱ";
            }

        } catch (error) {
            console.error("Error al cambiar canción:", error);
        }
    }

    // Eventos de los botones
    playButton.addEventListener("click", togglePlayback);

    nextButton.addEventListener("click", () => {
        changeSong("next");
    });

    previousButton.addEventListener("click", () => {
        changeSong("previous");
    });

    // Cuando termina una canción, reproduce la siguiente
    audioPlayer.addEventListener("ended", () => {
        changeSong("next");
    });

    // Actualizar el botón si el audio se pausa o reproduce
    audioPlayer.addEventListener("pause", () => {
        playButton.textContent = "▶";
    });

    audioPlayer.addEventListener("play", () => {
        playButton.textContent = "Ⅱ";
    });

    // Inicializar reproductor
    loadMusic();
}
