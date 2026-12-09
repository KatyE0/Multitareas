from flask import Flask, jsonify, render_template, request
import sqlite3
from pathlib import Path

#Librerias para el temporizador :)
from time import time
from math import ceil


app = Flask(__name__)
DB_PATH = Path(__file__).with_name("organizador.db")
#Podomoro inicial
POMODORO_MODES = {
    "focus": 25,
    "short": 5,
    "long": 15
}

pomodoro = {
    "duration": 25 * 60,
    "remaining": 25 * 60,
    "end_at": None,
    "running": False,
    "mode": "focus"
}

# PODOMORO
#NOta pa mi
 #ceil() -> redondea hacia aribba segundos restantes

#Funcion cuenta regresiva
def cuenta_atras():
    # Ver si le dio play
    if pomodoro["running"]:
        remaining= ceil(pomodoro["end_at"] - time())
        
        pomodoro["remaining"] = max(0,remaining)
        
        #Cuando acabe la cuenta regresiva
        if pomodoro["remaining"] == 0:
            pomodoro["running"] = False
            pomodoro["end_at"] = None
            
    return{
        "duration": pomodoro["duration"],
        "remaining": pomodoro["remaining"],
        "running": pomodoro["running"],
        "mode": pomodoro["mode"]
    }
        
    

#Conexion con flash

#Metodos get 
@app.get("/")
def home():
    return render_template("index.html")


@app.get("/api/pomodoro")
def pomodoro_status():
    return jsonify(cuenta_atras())

#Metodos post
#Inicio/pausa

@app.post("/api/pomodoro/toggle")
def pomodoro_toggle():

    cuenta_atras()

    if pomodoro["running"]:
        pomodoro["running"] = False
        pomodoro["end_at"] = None

    elif pomodoro["remaining"] > 0:
        pomodoro["end_at"] = time() + pomodoro["remaining"]
        pomodoro["running"] = True

    return jsonify(cuenta_atras())

#Modalidad
@app.post("/api/pomodoro/mode")
def pomodoro_mode():

    data = request.get_json(silent=True) or {}
    mode = data.get("mode")

    if mode not in POMODORO_MODES:
        return jsonify({"error": "Modalidad no válida"}), 400

    minutes = POMODORO_MODES[mode]

    pomodoro["duration"] = minutes * 60
    pomodoro["remaining"] = minutes * 60
    pomodoro["running"] = False
    pomodoro["end_at"] = None
    pomodoro["mode"] = mode

    return jsonify(cuenta_atras())

@app.post("/api/pomodoro/reset")
def pomodoro_reset():

    pomodoro["running"] = False
    pomodoro["end_at"] = None
    pomodoro["remaining"] = pomodoro["duration"]

    return jsonify(cuenta_atras())

if __name__ == "__main__":
    # init_db()
    app.run(debug=True)
