from functools import lru_cache
from app.clients.yandex import YandexClient
from app.config import YANDEX_MUSIC_TOKEN


@lru_cache
def get_yandex_client() -> YandexClient:
    """Создаётся один раз, кешируется. В тестах легко подменить через app.dependency_overrides."""
    return YandexClient(YANDEX_MUSIC_TOKEN)