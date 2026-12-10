from pydantic import BaseModel, Field


class Inmueble(BaseModel):
    titulo_anuncio: str = Field(..., min_length=2, example="Apartamento Dúplex en Chapinero")
    zona_ciudad: str = Field(..., min_length=2, example="Bogotá - Chapinero")
    canon_arriendo: float = Field(..., gt=0, example=2400000)
    disponible: bool = Field(default=True)
    imagen_url: str = Field(..., min_length=5, description="URL pública de la imagen del inmueble")


class InmuebleResponse(Inmueble):
    id: str


class VisitaAgendada(BaseModel):
    inmueble_id: str = Field(..., min_length=2, example="65f1a2b3c4d5e6f7a8b9c0d1")
    interesado: str = Field(..., min_length=2, example="Camila Rojas")
    fecha_visita: str = Field(..., min_length=4, example="2026-12-18")


class VisitaResponse(VisitaAgendada):
    id: str
    titulo_inmueble: str | None = None


class EstadisticasResponse(BaseModel):
    total_catalogo: int
    activos_disponibles: int
    inactivos_agotados: int
    total_operaciones: int