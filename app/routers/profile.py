from fastapi import APIRouter, Depends, HTTPException
from app.clients.yandex import YandexClient
from app.dependencies import get_yandex_client
from app.schemas.profile import ProfileDTO

router = APIRouter(prefix="/api", tags=["profile"])


@router.get("/profile", response_model=ProfileDTO)
def get_profile(client: YandexClient = Depends(get_yandex_client)):
    try:
        return ProfileDTO(**client.get_profile())
    except ValueError as e:
        raise HTTPException(status_code=401, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=502, detail=f"Ошибка Яндекс.Музыки: {e}")