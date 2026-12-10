from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from database import propiedades_collection, visitas_collection
from models import (
    Inmueble,
    InmuebleResponse,
    VisitaAgendada,
    VisitaResponse,
    EstadisticasResponse,
)

app = FastAPI(title="API Inmobiliaria Hogar & Llave - Grupo 7")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def serializar_inmueble(doc) -> dict:
    return {
        "id": str(doc["_id"]),
        "titulo_anuncio": doc["titulo_anuncio"],
        "zona_ciudad": doc["zona_ciudad"],
        "canon_arriendo": doc["canon_arriendo"],
        "disponible": doc["disponible"],
        "imagen_url": doc["imagen_url"],
    }


def serializar_visita(doc, titulo_inmueble: str | None = None) -> dict:
    return {
        "id": str(doc["_id"]),
        "inmueble_id": doc["inmueble_id"],
        "interesado": doc["interesado"],
        "fecha_visita": doc["fecha_visita"],
        "titulo_inmueble": titulo_inmueble,
    }


@app.get("/")
async def root():
    return {"mensaje": "API Inmobiliaria Hogar & Llave (Grupo 7) activa"}


# --- COLECCIÓN 1: propiedades (Catálogo Maestro) ---
@app.get("/api/propiedades", response_model=list[InmuebleResponse])
async def listar_propiedades():
    items = []
    async for doc in propiedades_collection.find({}):
        items.append(serializar_inmueble(doc))
    return items


@app.post("/api/propiedades", response_model=InmuebleResponse, status_code=201)
async def crear_propiedad(inmueble: Inmueble):
    nuevo = inmueble.model_dump()
    res = await propiedades_collection.insert_one(nuevo)
    creado = await propiedades_collection.find_one({"_id": res.inserted_id})
    return serializar_inmueble(creado)


@app.put("/api/propiedades/{id}", response_model=InmuebleResponse)
async def actualizar_propiedad(id: str, inmueble: Inmueble):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=404, detail="ID de inmueble no válido o no encontrado")
    res = await propiedades_collection.update_one(
        {"_id": ObjectId(id)}, {"$set": inmueble.model_dump()}
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Inmueble no encontrado")
    actualizado = await propiedades_collection.find_one({"_id": ObjectId(id)})
    return serializar_inmueble(actualizado)


@app.delete("/api/propiedades/{id}")
async def eliminar_propiedad(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=404, detail="ID de inmueble no válido o no encontrado")
    res = await propiedades_collection.delete_one({"_id": ObjectId(id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Inmueble no encontrado")
    return {"mensaje": "Inmueble eliminado correctamente"}


# --- COLECCIÓN 2: visitas_agendadas (Operaciones / Movimientos) ---
@app.get("/visitas_agendadas", response_model=list[VisitaResponse])
async def listar_visitas():
    visitas = []
    async for doc in visitas_collection.find({}):
        titulo = None
        if ObjectId.is_valid(doc.get("inmueble_id", "")):
            inm = await propiedades_collection.find_one({"_id": ObjectId(doc["inmueble_id"])})
            if inm:
                titulo = inm.get("titulo_anuncio")
        visitas.append(serializar_visita(doc, titulo))
    return visitas


@app.post("/visitas_agendadas", response_model=VisitaResponse, status_code=201)
async def crear_visita(visita: VisitaAgendada):
    if not ObjectId.is_valid(visita.inmueble_id):
        raise HTTPException(status_code=404, detail="El inmueble vinculado no existe")
    inmueble_existente = await propiedades_collection.find_one(
        {"_id": ObjectId(visita.inmueble_id)}
    )
    if not inmueble_existente:
        raise HTTPException(status_code=404, detail="No existe un inmueble con ese ID en propiedades")

    nuevo = visita.model_dump()
    res = await visitas_collection.insert_one(nuevo)
    creado = await visitas_collection.find_one({"_id": res.inserted_id})
    return serializar_visita(creado, inmueble_existente.get("titulo_anuncio"))


@app.delete("/visitas_agendadas/{id}")
async def eliminar_visita(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=404, detail="ID de visita no válido o no encontrado")
    res = await visitas_collection.delete_one({"_id": ObjectId(id)})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Visita no encontrada")
    return {"mensaje": "Visita eliminada correctamente"}


# --- ANALÍTICA EN TIEMPO REAL ---
@app.get("/estadisticas", response_model=EstadisticasResponse)
async def obtener_estadisticas():
    total_catalogo = await propiedades_collection.count_documents({})
    activos_disponibles = await propiedades_collection.count_documents({"disponible": True})
    inactivos_agotados = await propiedades_collection.count_documents({"disponible": False})
    total_operaciones = await visitas_collection.count_documents({})
    return {
        "total_catalogo": total_catalogo,
        "activos_disponibles": activos_disponibles,
        "inactivos_agotados": inactivos_agotados,
        "total_operaciones": total_operaciones,
    }