import os
from fastapi import FastAPI
from contextlib import asynccontextmanager
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base
import app.models
import firebase_admin
from firebase_admin import credentials

# === Firebase Initialization ===
# Dynamically search for keys in the current folder (where the terminal is running)
cred_path = os.path.join(os.getcwd(), "firebase-credentials.json")

if not firebase_admin._apps:   
    try:
        cred = credentials.Certificate(cred_path)
        firebase_admin.initialize_app(cred)
        print(f"Firebase успішно ініціалізовано! Ключ знайдено: {cred_path}")
    except ValueError:
        print("ПОМИЛКА: Неправильний формат ключа Firebase.")
    except FileNotFoundError:
        print(f"КРИТИЧНА ПОМИЛКА: Не знайдено файл {cred_path}!")
        print("Будь ласка, переконайтеся, що файл називається саме так і лежить у кореневій папці.")
    except Exception as e:
        print(f"ІНША ПОМИЛКА FIREBASE: {e}")

from app.routers import users, subjects, tasks

try:
    cred = credentials.Certificate("firebase-credentials.json")
    firebase_admin.initialize_app(cred)
    print("Firebase успішно ініціалізовано!")
except Exception as e:
    print(f"Помилка ініціалізації Firebase: {e}")

# Lifecycle Manager
@asynccontextmanager
async def lifespan(app: FastAPI):
    # Server startup logic
    print("Підключення до БД та створення таблиць...")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Таблицю створено!")
    
    yield # The server stops and starts accepting requests from users.
    
    # Server shutdown logic
    print("Сервер вимикається... Зʼєднання із Базою Даних закривається...")
    await engine.dispose()


app = FastAPI(
    title="Student Planner",
    lifespan=lifespan
)

# Allowing requests from a React application
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], # Vite server address
    allow_credentials=True,
    allow_methods=["*"], # Allowing all methods (GET, POST, DELETE, etc.)
    allow_headers=["*"], # Allow all headers
)

# Connecting the router to the application
app.include_router(users.router)
app.include_router(subjects.router)
app.include_router(tasks.router)

@app.get("/")
async def root():
    return {"message": "Hello World!"}

