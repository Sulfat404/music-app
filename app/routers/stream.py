from fastapi import APIRouter, Depends, HTTPException, Header
from fastapi.responses import StreamingResponse
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client

router = APIRouter(prefix="/api", tags=["stream"])

@router.get("/stream/{track_id}")
def stream_track(
    track_id: str,
    range_header: str = Header(None, alias="Range"),
    client: YandexClient = Depends(get_yandex_client),
):
    try:
        upstream = client.get_stream(track_id, range_header)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка стриминга: {e}")

    # Пробрасываем заголовки, чтобы работал слайдер и перемотка
    headers = {}
    for h in ["Content-Range", "Accept-Ranges", "Content-Length"]:
        if h in upstream.headers:
            headers[h] = upstream.headers[h]

    return StreamingResponse(
        upstream.iter_content(chunk_size=8192),
        status_code=upstream.status_code,
        media_type="audio/mpeg",
        headers=headers,
    )