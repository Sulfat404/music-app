from fastapi import APIRouter, Depends, HTTPException
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client
from app.schemas.wave import WaveTracksResponse

router = APIRouter(prefix="/api/wave", tags=["wave"])

@router.get("/tracks", response_model=WaveTracksResponse)
def get_wave_tracks(client: YandexClient = Depends(get_yandex_client)):
    try:
        return client.get_wave_tracks()
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка получения волны: {e}")

@router.post("/feedback")
def send_feedback(
    type_: str,
    track_id: str = None,
    batch_id: str = None,
    client: YandexClient = Depends(get_yandex_client),
):
    success = client.send_wave_feedback("user:onyourwave", type_, track_id, batch_id)
    if not success:
        raise HTTPException(status_code=502, detail="Не удалось отправить feedback")
    return {"status": "ok"}