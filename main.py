from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import Response, FileResponse
from pathlib import Path
from app.routers import search, profile, stream, wave, podcasts, likes

app = FastAPI(title="Music Web App")

# API-роутеры
app.include_router(search.router)
app.include_router(profile.router)
app.include_router(stream.router)
app.include_router(wave.router)
app.include_router(podcasts.router)
app.include_router(likes.router)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)


# Монтируем статические файлы из папки frontend
# Путь к папке сборки, где лежат готовый JS и CSS
DIST_DIR = Path(__file__).parent / "frontend" / "dist"
app.mount("/assets", StaticFiles(directory=DIST_DIR / "assets"), name="assets")

from fastapi.responses import HTMLResponse

# Этот маршрут должен идти ПОСЛЕ всех API-роутов
@app.get("/{full_path:path}", response_class=HTMLResponse)
def serve_spa(full_path: str):
    # Для любого пути, который не является API или статикой,
    # возвращаем index.html. React Router сам разберется, что показать.
    return HTMLResponse((DIST_DIR / "index.html").read_text(encoding="utf-8"))