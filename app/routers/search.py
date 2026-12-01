from fastapi import APIRouter, Depends, HTTPException
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client
from app.schemas.track import SearchResponse

router = APIRouter(prefix="/api", tags=["search"])


@router.get("/search", response_model=SearchResponse)
def search_tracks(query: str, client: YandexClient = Depends(get_yandex_client)):
    try:
        tracks = client.search(query)
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка Яндекс.Музыки: {e}")
    return SearchResponse(tracks=tracks)