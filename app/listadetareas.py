import json
import os
from datetime import datetime

ARCHIVO_TAREAS = "tareas.json"

def cargar_tareas():
    """Carga la lista de tareas desde el archivo JSON. Si no existe, devuelve una lista vacía."""
    if os.path.exists(ARCHIVO_TAREAS):
        with open(ARCHIVO_TAREAS, "r", encoding="utf-8") as archivo:
            try:
                return json.load(archivo)
            except json.JSONDecodeError:
                return []
    return []


def guardar_tareas(tareas):
    """Guarda la lista actualizada de tareas en el archivo JSON."""
    with open(ARCHIVO_TAREAS, "w", encoding="utf-8") as archivo:
        json.dump(tareas, archivo, indent=4, ensure_ascii=False)


def obtener_tareas(filtro="todas"):
    """
    Devuelve las tareas según el filtro indicado:
    - 'todas': devuelve todas las tareas
    - 'pendientes': solo las no completadas
    - 'completadas': solo las ya realizadas
    """
    tareas = cargar_tareas()
    if filtro == "pendientes":
        return [t for t in tareas if not t["completada"]]
    elif filtro == "completadas":
        return [t for t in tareas if t["completada"]]
    return tareas


def agregar_tarea(titulo, descripcion="", prioridad="Media"):
    """Crea una nueva tarea con ID único y la guarda."""
    tareas = cargar_tareas()
    
    # Genera un ID nuevo tomando el máximo actual + 1
    nuevo_id = max([t["id"] for t in tareas], default=0) + 1
    
    nueva_tarea = {
        "id": nuevo_id,
        "titulo": titulo.strip(),
        "descripcion": descripcion.strip(),
        "prioridad": prioridad,  # Ej: "Alta", "Media", "Baja"
        "completada": False,
        "fecha_creacion": datetime.now().strftime("%Y-%m-%d %H:%M")
    }
    
    tareas.append(nueva_tarea)
    guardar_tareas(tareas)
    return nueva_tarea


def cambiar_estado_tarea(id_tarea):
    """Alterna el estado de una tarea entre completada (True) y pendiente (False)."""
    tareas = cargar_tareas()
    for tarea in tareas:
        if tarea["id"] == id_tarea:
            tarea["completada"] = not tarea["completada"]
            guardar_tareas(tareas)
            return tarea
    return None


def editar_tarea(id_tarea, nuevo_titulo=None, nueva_descripcion=None, nueva_prioridad=None):
    """Modifica los campos de una tarea existente buscando por su ID."""
    tareas = cargar_tareas()
    for tarea in tareas:
        if tarea["id"] == id_tarea:
            if nuevo_titulo is not None:
                tarea["titulo"] = nuevo_titulo.strip()
            if nueva_descripcion is not None:
                tarea["descripcion"] = nueva_descripcion.strip()
            if nueva_prioridad is not None:
                tarea["prioridad"] = nueva_prioridad
            guardar_tareas(tareas)
            return tarea
    return None


def eliminar_tarea(id_tarea):
    """Elimina una tarea por su ID. Devuelve True si la borró, False si no existía."""
    tareas = cargar_tareas()
    tareas_filtradas = [t for t in tareas if t["id"] != id_tarea]
    
    if len(tareas_filtradas) < len(tareas):
        guardar_tareas(tareas_filtradas)
        return True
    return False


# --- BLOQUE DE PRUEBA (solo se ejecuta si corres este archivo directamente) ---
if __name__ == "__main__":
    print("Agregando tareas de prueba...")
    t1 = agregar_tarea("Terminar circuito en Altium", "Revisar pistas de alimentación", "Alta")
    t2 = agregar_tarea("Estudiar Termodinámica", "Repasar ciclos de potencia", "Media")
    
    print("\nTareas actuales:")
    print(obtener_tareas())
    
    print(f"\nMarcando tarea {t1['id']} como completada...")
    cambiar_estado_tarea(t1["id"])
    
    print("\nTareas pendientes:")
    print(obtener_tareas("pendientes"))