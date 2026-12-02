from fastapi import APIRouter, Depends, HTTPException
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client
from app.schemas.podcast import PodcastsResponse

router = APIRouter(prefix="/api", tags=["podcasts"])

@router.get("/podcasts", response_model=PodcastsResponse)
def get_podcasts(client: YandexClient = Depends(get_yandex_client)):
    try:
        podcasts = client.get_podcasts()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка получения подкастов: {e}")
    return PodcastsResponse(podcasts=podcasts)