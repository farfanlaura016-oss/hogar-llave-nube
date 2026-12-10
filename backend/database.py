from motor.motor_asyncio import AsyncIOMotorClient
from decouple import config

MONGODB_URL = config("MONGODB_URL")
DATABASE_NAME = config("DATABASE_NAME", default="inmobiliaria_db")

client = AsyncIOMotorClient(MONGODB_URL)
database = client[DATABASE_NAME]

propiedades_collection = database.get_collection("propiedades")
visitas_collection = database.get_collection("visitas_agendadas")