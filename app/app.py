from flask import Flask, jsonify, render_template, request, url_for

import sqlite3
import listadetareas

from pathlib import Path

#Librerias para el temporizador :)
from time import time
from math import ceil



app = Flask(__name__)

# ---------------------------------------------------------
# °°°°°°°°°°°°°°°°°°°° Podomoro °°°°°°°°°°°°°°°°°°°°°°°°°°°
# ---------------------------------------------------------

#Conectar con js
POMODORO_MODES = {
    "focus": 25,
    "short": 5,
    "long": 15
}
#establecer parametros iniciales
pomodoro = {
    "duracion": 25 * 60,
    "restante": 25 * 60,
    "fin": None,
    "activo": False,
    "modo": "focus"
}

#NOta pa mi
#ceil() -> redondea hacia aribba segundos restantes

#Funcion cuenta regresiva
def cuenta_atras():
    # Ver si le dio play
    
    if pomodoro["activo"]:
        restante= ceil(pomodoro["fin"] - time())
        
        pomodoro["restante"] = max(0,restante)
        
        #Cuando acabe la cuenta regresiva
        if pomodoro["restante"] == 0:
            pomodoro["activo"] = False
            pomodoro["fin"] = None
            
    return{
        "duracion": pomodoro["duracion"],
        "restante": pomodoro["restante"],
        "activo": pomodoro["activo"],
        "modo": pomodoro["modo"]
    }
        

# ---------------------------------------------------------
# °°°°°°°°°°°°°°°°°°°° Reproductor de musica °°°°°°°°°°°°°°°°°°°°°°°°°°°
# ---------------------------------------------------------

AUDIO_FOLDER = Path(app.static_folder) / "audio"

AUDIO_EXTENSIONS = {".mp3"}


def get_music_library():
    #Bucar archivos
    AUDIO_FOLDER.mkdir(parents=True, exist_ok=True)
    #guardarlos
    songs = []

    for file in AUDIO_FOLDER.iterdir():

        if file.is_file() and file.suffix.lower() in AUDIO_EXTENSIONS:

            songs.append({
                "title": file.stem,
                "filename": file.name,
                "url": url_for(
                    "static",
                    filename=f"audio/{file.name}"
                )
            })

    # Orden alfabético
    songs.sort(key=lambda song: song["title"].lower())

    return songs



# ---------------------------------------------------------
# °°°°°°°°°°°°°°°°°°°° Conexion con flash °°°°°°°°°°°°°°°°°°°°°°°°°°°
# ---------------------------------------------------------

# ********** Metodos get para conectar con HTML **************

@app.get("/")
def home():
    return render_template("index.html")

# --------- Podomoro ----------

@app.get("/api/pomodoro")
def pomodoro_status():
    return jsonify(cuenta_atras())

# --------- Reproductor ----------

@app.get("/api/music")
def music_library():

    songs = get_music_library()

    return jsonify({
        "songs": songs,
        "total": len(songs)
    })



# ********** Metodos post para conectar con HTML **************

# --------- Podomoro ----------

#Inicio/pausa
@app.post("/api/pomodoro/control")
def pomodoro_control():

    cuenta_atras()

    if pomodoro["activo"]:
        pomodoro["activo"] = False
        pomodoro["fin"] = None

    elif pomodoro["restante"] > 0:
        pomodoro["fin"] = time() + pomodoro["restante"]
        pomodoro["activo"] = True

    return jsonify(cuenta_atras())

#Modalidad
@app.post("/api/pomodoro/modo")
def pomodoro_modo():

    data = request.get_json(silent=True) or {}
    modo = data.get("modo")

    if modo not in POMODORO_MODES:
        return jsonify({"error": "Modalidad no válida"}), 400

    minutes = POMODORO_MODES[modo]

    pomodoro["duracion"] = minutes * 60
    pomodoro["restante"] = minutes * 60
    pomodoro["activo"] = False
    pomodoro["fin"] = None
    pomodoro["modo"] = modo 

    return jsonify(cuenta_atras())

#Reinicio
@app.post("/api/pomodoro/reset")
def pomodoro_reset():

    pomodoro["activo"] = False
    pomodoro["fin"] = None
    pomodoro["restante"] = pomodoro["duracion"]

    return jsonify(cuenta_atras())


# --------- Reproductor ----------

@app.post("/api/music/navigate")
def music_navigate():

    data = request.get_json(silent=True) or {}

    direction = data.get("direction")
    current_index = data.get("current_index", 0)

    songs = get_music_library()

    if not songs:
        return jsonify({
            "error": "No hay canciones disponibles."
        }), 404

    if direction not in ("next", "previous"):
        return jsonify({
            "error": "Dirección no válida."
        }), 400

    try:
        current_index = int(current_index)
    except (ValueError, TypeError):
        return jsonify({
            "error": "Índice de canción no válido."
        }), 400

    # Si el índice está fuera de rango, comenzamos desde la primera
    if not 0 <= current_index < len(songs):
        current_index = 0

    if direction == "next":
        new_index = (current_index + 1) % len(songs)

    else:
        new_index = (current_index - 1) % len(songs)

    return jsonify({
        "index": new_index,
        "song": songs[new_index]
    })





#To-do list



#Metodos para editar y gestionar tareas

# 2. API: Obtener tareas (GET) -> /api/tareas o /api/tareas?filtro=pendientes
@app.route("/api/tareas", methods=["GET"])
def api_obtener_tareas():
    filtro = request.args.get("filtro", "todas")
    tareas = listadetareas.obtener_tareas(filtro)
    return jsonify(tareas), 200


# 3. API: Crear una tarea nueva (POST) -> /api/tareas
@app.route("/api/tareas", methods=["POST"])
def api_agregar_tarea():
    datos = request.get_json()
    
    if not datos or not datos.get("titulo"):
        return jsonify({"error": "El título es obligatorio"}), 400

    nueva = listadetareas.agregar_tarea(
        titulo=datos["titulo"],
        descripcion=datos.get("descripcion", ""),
        prioridad=datos.get("prioridad", "Media")
    )
    return jsonify(nueva), 201


# 4. API: Marcar como completada o pendiente (PATCH) -> /api/tareas/1/estado
@app.route("/api/tareas/<int:id_tarea>/estado", methods=["PATCH"])
def api_cambiar_estado(id_tarea):
    tarea_actualizada = listadetareas.cambiar_estado_tarea(id_tarea)
    if tarea_actualizada is None:
        return jsonify({"error": "Tarea no encontrada"}), 404
    return jsonify(tarea_actualizada), 200


# 5. API: Editar texto, descripción o prioridad (PUT) -> /api/tareas/1
@app.route("/api/tareas/<int:id_tarea>", methods=["PUT"])
def api_editar_tarea(id_tarea):
    datos = request.get_json() or {}
    tarea_editada = listadetareas.editar_tarea(
        id_tarea=id_tarea,
        nuevo_titulo=datos.get("titulo"),
        nueva_descripcion=datos.get("descripcion"),
        nueva_prioridad=datos.get("prioridad")
    )
    if tarea_editada is None:
        return jsonify({"error": "Tarea no encontrada"}), 404
    return jsonify(tarea_editada), 200


# 6. API: Eliminar una tarea (DELETE) -> /api/tareas/1
@app.route("/api/tareas/<int:id_tarea>", methods=["DELETE"])
def api_eliminar_tarea(id_tarea):
    eliminada = listadetareas.eliminar_tarea(id_tarea)
    if not eliminada:
        return jsonify({"error": "Tarea no encontrada"}), 404
    return jsonify({"mensaje": "Tarea eliminada correctamente"}), 200




#API Clima





if __name__ == "__main__":
    # init_db()
    app.run(debug=True)
