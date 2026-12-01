from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client

router = APIRouter(prefix="/api", tags=["stream"])


@router.get("/stream/{track_id}")
def stream_track(track_id: str, client: YandexClient = Depends(get_yandex_client)):
    try:
        upstream = client.get_stream(track_id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка стриминга: {e}")

    return StreamingResponse(
        upstream.iter_content(chunk_size=8192),
        media_type="audio/mpeg",
    )