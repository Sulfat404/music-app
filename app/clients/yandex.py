import requests
from yandex_music import Client


# Справочник известных регионов (ID → название).
# Пополняйте по необходимости — официального полного списка в библиотеке нет.
_REGION_NAMES = {
    1: "Москва и область",
    2: "Санкт-Петербург и область",
    225: "Россия",
    187: "Украина",
    149: "Беларусь",
    159: "Казахстан",
}


def _as_str(value, default: str = "Не указано") -> str:
    """Безопасно приводит любое значение к строке.
    None и пустая строка → default. Числа → str(число)."""
    if value is None or value == "":
        return default
    return str(value)


def _region_name(region_id) -> str:
    """Превращает числовой ID региона в название, если оно известно."""
    if region_id is None:
        return "Не указан"
    try:
        return _REGION_NAMES.get(int(region_id), f"Регион {region_id}")
    except (TypeError, ValueError):
        return str(region_id)


class YandexClient:
    """Единственное место, которое знает про библиотеку yandex_music."""

    def __init__(self, token: str):
        self._client = Client(token).init()

    # ---------- Поиск ----------

    def search(self, query: str, limit: int = 10) -> list[dict]:
        result = self._client.search(query)
        if not result or not result.tracks:
            return []

        tracks = []
        for t in result.tracks.results[:limit]:
            track_id = getattr(t, "track_id", None) or getattr(t, "id", None)
            if track_id is None:
                continue
            tracks.append({
                "id": str(track_id),
                "title": t.title or "Без названия",
                "artist": ", ".join(a.name for a in t.artists) if t.artists else "Unknown",
            })
        return tracks

    # ---------- Профиль ----------

    def get_profile(self) -> dict:
        status = self._client.account_status()
        if not status or not status.account:
            raise ValueError("Не удалось получить профиль. Проверьте токен.")

        account = status.account
        return {
            "full_name": _as_str(account.full_name or account.display_name),
            "display_name": _as_str(account.display_name),
            "email": _as_str(getattr(account, "login", None)),
            "birthday": _as_str(account.birthday),
            "region": _region_name(account.region),
            "registered_at": _as_str(getattr(account, "registered_at", None)),
        }

    # ---------- Стриминг ----------

    def get_stream(self, track_id: str) -> requests.Response:
        """Возвращает уже открытый поток с CDN Яндекса."""
        track = self._client.tracks([track_id])[0]
        download_info = track.get_download_info(get_direct_links=True)
        if not download_info or not download_info[0].direct_link:
            raise ValueError("Нет доступной ссылки на mp3")

        upstream = requests.get(download_info[0].direct_link, stream=True)
        upstream.raise_for_status()
        return upstream

    # ---------- Моя волна ----------

    def get_wave_tracks(self) -> dict:
        """Получает порцию треков из «Моей волны»."""
        result = self._client.rotor_station_tracks("user:onyourwave")
        if not result or not result.sequence:
            return {"tracks": [], "batch_id": None}

        tracks = []
        for item in result.sequence:
            track = getattr(item, "track", None)
            if not track:
                continue
            tracks.append({
                "id": str(track.id),
                "title": track.title or "Без названия",
                "artist": ", ".join(a.name for a in track.artists) if track.artists else "Unknown",
            })
        return {"tracks": tracks, "batch_id": result.batch_id}

    def send_wave_feedback(
        self,
        station: str,
        type_: str,
        track_id: str | None = None,
        batch_id: str | None = None,
    ) -> bool:
        """Отправляет событие прослушивания для обучения волны."""
        try:
            self._client.rotor_station_feedback(
                station=station,
                type_=type_,
                track_id=track_id,
                batch_id=batch_id,
            )
            return True
        except Exception:
            return False