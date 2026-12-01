from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import StreamingResponse
from yandex_music import Client
import os
import requests
print("DEBUG static path:", os.path.abspath("static"))
from dotenv import load_dotenv

load_dotenv()
TOKEN = os.getenv("YANDEX_MUSIC_TOKEN")

if not TOKEN:
    raise ValueError("Токен не найден. Проверьте файл .env")

app = FastAPI()
client = Client(TOKEN).init()


@app.get("/api/search")
def search_tracks(query: str):
    result = client.search(query)
    tracks = []
    for t in result.tracks.results[:10]:
        track_id = getattr(t, 'track_id', None) or getattr(t, 'id', None)
        if track_id is None:
            continue
        tracks.append({
            "id": str(track_id),
            "title": t.title,
            "artist": ", ".join(a.name for a in t.artists) if t.artists else "Unknown",
        })
    return {"tracks": tracks}


@app.get("/api/stream/{track_id}")
def stream_track(track_id: str):
    """Получает прямую ссылку на mp3 и проксирует аудиопоток."""
    try:
        track = client.tracks([track_id])[0]
        # get_direct_links=True сразу просит у API готовую ссылку на файл
        download_info = track.get_download_info(get_direct_links=True)
        if not download_info:
            raise HTTPException(status_code=404, detail="Нет доступных файлов для этого трека")

        direct_link = download_info[0].direct_link
        if not direct_link:
            raise HTTPException(status_code=404, detail="Не удалось получить прямую ссылку")

        # Скачиваем аудио с серверов Яндекса потоком и отдаём клиенту
        upstream = requests.get(direct_link, stream=True)
        upstream.raise_for_status()

        return StreamingResponse(
            upstream.iter_content(chunk_size=8192),
            media_type="audio/mpeg",
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ошибка стриминга: {e}")

@app.get("/api/profile")
def get_profile():
    # account_status() возвращает объект Status, а не Account
    status = client.account_status()
    if not status or not status.account:
        raise HTTPException(status_code=401, detail="Не удалось получить профиль. Проверьте токен.")

    account = status.account  # вот здесь лежит нужный объект с full_name, birthday и т.д.

    profile = {
        "full_name": account.full_name or account.display_name or "Не указано",
        "display_name": account.display_name or "Не указано",
        # Поле login может называться по-разному, getattr подстрахует
        "email": getattr(account, "login", None) or "Не указан",
        "birthday": account.birthday or "Не указана",
        "region": account.region or "Не указан",
        "registered_at": getattr(account, "registered_at", None) or "Неизвестно",
    }
    return profile


# Раздаём статические файлы из папки static
app.mount("/", StaticFiles(directory="static", html=True), name="static")