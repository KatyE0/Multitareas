
// °°°°°°°°°°°°°°°°°°°  Nevagacion °°°°°°°°°°°°°°°°°°°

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



// °°°°°°°°°°°°°°°°°°°  Podomoro °°°°°°°°°°°°°°°°°°° 

let temporizadorAnteriorActivo = false;
let modoAnterior = "focus";

// inicializar alarma
const alarmaPomodoro = new Audio("/static/assets/alarma.mp3");
function sonarAlarma() {
    alarmaPomodoro.currentTime = 0;

    alarmaPomodoro.play().catch(error => {
        console.error("No se pudo reproducir la alarma:", error);
    });
}

document.addEventListener("DOMContentLoaded", () => {

    const reloj_pantalla = document.querySelector("#view-pomodoro .tiempo");

    const control_tiempo_btn = document.querySelectorAll("#view-pomodoro .btn-accion");

    const resetButton = document.querySelector("#reset-pomodoro");

    // Asiganr cada boton con su valor
    const control_btn = control_tiempo_btn[0];
    const podomoro_btn = control_tiempo_btn[1];
    const desc_corto_btn = control_tiempo_btn[2];
    const desc_largo_btn = control_tiempo_btn[3];

    // Pasae segundos a MM:SS
    function Cambio(segundos) {

        const minutos = Math.floor(segundos / 60);
        const segundos_faltantes = segundos % 60;

        return `${String(minutos).padStart(2, "0")}:${String(segundos_faltantes).padStart(2, "0")}`;
    }

    // Actualizar interfaz
    function actualizarReloj(data) {

      //Actualizar pantalla
      reloj_pantalla.textContent = Cambio(data.restante);

      control_btn.textContent = data.activo
          ? "Pausar"
          : "Iniciar";


      //Marcar el que se este usando
      podomoro_btn.classList.toggle("selected", data.modo === "focus");

      desc_corto_btn.classList.toggle("selected", data.modo === "short");

      desc_largo_btn.classList.toggle("selected",data.modo === "long");
    }

    // Consultar estado al servidor
    async function getTiempoEstado() {
        try {
            const response = await fetch("/api/pomodoro");

            if (!response.ok) {
                throw new Error("Error al consultar el temporizador");
                alert("Error al consultar el temporizador");
            }

            const data = await response.json();

            // Detectar cuando termina el temporizador
            if (temporizadorAnteriorActivo && !data.activo && data.restante === 0) {
                sonarAlarma();
            }

            // Actualizar el estado anterior
            temporizadorAnteriorActivo = data.activo;
            modoAnterior = data.modo;

            actualizarReloj(data);

        } catch (error) {
            console.error(error);
        }
    }

    // Iniciar o pausar
    control_btn.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/control", {
                method: "POST"
            });

            const data = await response.json();

            actualizarReloj(data);

        } catch (error) {
            console.error("Error al iniciar el Pomodoro:", error);
            alert("Error al iniciar el Pomodoro");

        }

    });

    //Concetracion
        podomoro_btn.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/modo", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    modo: "focus"
                })
            });

            const data = await response.json();

            actualizarReloj(data);

        } catch (error) {
            console.error(error);
        }

    });

    // descansos
    desc_corto_btn.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/modo", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    modo: "short"
                })
            });

            const data = await response.json();

            actualizarReloj(data);

        } catch (error) {
            console.error(error);
        }

    });

    // Seleccionar descanso largo
    desc_largo_btn.addEventListener("click", async () => {

        try {

            const response = await fetch("/api/pomodoro/modo", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    modo: "long"
                })
            });

            const data = await response.json();

            actualizarReloj(data);

        } catch (error) {
            console.error(error);
        }

    });
    // Reiniciar temporizador
    resetButton.addEventListener("click", async () => {

      try {

        const response = await fetch("/api/pomodoro/reset", {
            method: "POST"
        });

        const data = await response.json();

        actualizarReloj(data);

      } catch (error) {
        console.error("Error al reiniciar el Pomodoro:", error);
      }

    }); 

    // Consultar el estado cada segundo
    getTiempoEstado();

    setInterval(getTiempoEstado, 1000);

});



// °°°°°°°°°°°°°°°°°°°  MUsica °°°°°°°°°°°°°°°°°°° 

const audioPlayer = document.querySelector("#audio-player");

const musicSection = document.querySelector("#view-music");

if (musicSection) {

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

// control de volumen

const panelVolumen = document.querySelector("#panel-volumen");
const controlVolumen = document.querySelector("#volumen-musica");

// Modificar volumen

if (controlVolumen && audioPlayer) {

    controlVolumen.addEventListener("input", () => {
        const volumen = controlVolumen.value;

        audioPlayer.volume = volumen / 100;
    });

    audioPlayer.volume = 0.7;
}