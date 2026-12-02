from fastapi import APIRouter, Depends, HTTPException
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client
from app.schemas.track import LikedTracksResponse

router = APIRouter(prefix="/api", tags=["likes"])

@router.get("/likes", response_model=LikedTracksResponse)
def get_liked_tracks(client: YandexClient = Depends(get_yandex_client)):
    try:
        tracks = client.get_liked_tracks()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка получения лайков: {e}")
    return LikedTracksResponse(tracks=tracks)