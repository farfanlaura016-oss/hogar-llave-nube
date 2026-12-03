from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from bson import ObjectId
from database import propiedades_collection
from models import Inmueble, InmuebleResponse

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


@app.get("/")
async def root():
    return {"mensaje": "API Inmobiliaria Hogar & Llave activa"}


@app.get("/api/propiedades", response_model=list[InmuebleResponse])
async def listar_propiedades():
    propiedades = []
    cursor = propiedades_collection.find({})
    async for documento in cursor:
        propiedades.append(serializar_inmueble(documento))
    return propiedades


@app.post("/api/propiedades", response_model=InmuebleResponse, status_code=201)
async def crear_propiedad(inmueble: Inmueble):
    nuevo_doc = inmueble.model_dump()
    resultado = await propiedades_collection.insert_one(nuevo_doc)
    creado = await propiedades_collection.find_one({"_id": resultado.inserted_id})
    return serializar_inmueble(creado)


@app.put("/api/propiedades/{id}", response_model=InmuebleResponse)
async def actualizar_propiedad(id: str, inmueble: Inmueble):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID inválido")
    datos_actualizados = inmueble.model_dump()
    resultado = await propiedades_collection.update_one(
        {"_id": ObjectId(id)}, {"$set": datos_actualizados}
    )
    if resultado.matched_count == 0:
        raise HTTPException(status_code=404, detail="Inmueble no encontrado")
    actualizado = await propiedades_collection.find_one({"_id": ObjectId(id)})
    return serializar_inmueble(actualizado)


@app.patch("/api/propiedades/{id}/estado")
async def cambiar_estado(id: str, disponible: bool):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID inválido")
    resultado = await propiedades_collection.update_one(
        {"_id": ObjectId(id)}, {"$set": {"disponible": disponible}}
    )
    if resultado.matched_count == 0:
        raise HTTPException(status_code=404, detail="Inmueble no encontrado")
    return {"mensaje": "Estado actualizado correctamente"}


@app.delete("/api/propiedades/{id}")
async def eliminar_propiedad(id: str):
    if not ObjectId.is_valid(id):
        raise HTTPException(status_code=400, detail="ID inválido")
    resultado = await propiedades_collection.delete_one({"_id": ObjectId(id)})
    if resultado.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Inmueble no encontrado")
    return {"mensaje": "Inmueble eliminado correctamente"}