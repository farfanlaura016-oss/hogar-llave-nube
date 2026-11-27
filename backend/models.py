from pydantic import BaseModel, Field
from typing import Optional

class Inmueble(BaseModel):
    titulo_anuncio: str = Field(..., min_length=3, example="Apartamento Moderno en Chico")
    zona_ciudad: str = Field(..., min_length=2, example="Bogotá - Chapinero")
    canon_arriendo: float = Field(..., gt=0, example=2500000)
    disponible: bool = Field(default=True)
    imagen_url: str = Field(..., description="URL pública de la imagen del inmueble")

class InmuebleResponse(Inmueble):
    id: str

    