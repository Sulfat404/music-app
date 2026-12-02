from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.config import STATIC_DIR
from app.routers import search, profile, stream, wave, podcasts, likes

app = FastAPI(title="Yandex Music Web App")

# API-роутеры
app.include_router(search.router)
app.include_router(profile.router)
app.include_router(stream.router)
app.include_router(wave.router)
app.include_router(podcasts.router)
app.include_router(likes.router)

# Статика монтируется ПОСЛЕДНЕЙ — иначе она перехватит /api/*
app.mount("/", StaticFiles(directory=str(STATIC_DIR), html=True), name="static")