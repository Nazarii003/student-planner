import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase

# 1. Loading a variable from an .env file
load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

# Creating an Engine, an object that knows how to connect to the database
engine = create_async_engine(DATABASE_URL, echo=True)


# Створення сесій
async_session_maker = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base class for future models, from which all tables will inherit
class Base(DeclarativeBase):
    pass

# Function (dependency) that will be used in FastAPI to access the database
async def get_db():
    async with async_session_maker() as session:
        yield session
        
