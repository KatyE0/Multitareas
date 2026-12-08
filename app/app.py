from flask import Flask, jsonify, render_template, request
import sqlite3
from pathlib import Path

app = Flask(__name__)
DB_PATH = Path(__file__).with_name("organizador.db")


@app.get("/")
def home():
    return render_template("index.html")




if __name__ == "__main__":
    # init_db()
    app.run(debug=True)
