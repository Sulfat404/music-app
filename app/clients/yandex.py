import requests
from yandex_music import Client

_REGION_NAMES = {
    1: "Москва и область", 2: "Санкт-Петербург и область",
    225: "Россия", 187: "Украина", 149: "Беларусь", 159: "Казахстан",
}

def _as_str(value, default: str = "Не указано") -> str:
    if value is None or value == "":
        return default
    return str(value)

def _region_name(region_id) -> str:
    if region_id is None:
        return "Не указан"
    try:
        return _REGION_NAMES.get(int(region_id), f"Регион {region_id}")
    except (TypeError, ValueError):
        return str(region_id)

def _format_cover(uri: str, size: str = "400x400") -> str | None:
    """Превращает URI обложки в полный URL."""
    if not uri:
        return None
    if "%%" in uri:
        uri = uri.replace("%%", size)
    if not uri.startswith("http"):
        uri = "https://" + uri
    return uri


class YandexClient:
    def __init__(self, token: str):
        self._client = Client(token).init()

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
                "cover_url": _format_cover(t.cover_uri) if getattr(t, "cover_uri", None) else None,
            })
        return tracks

    def get_profile(self) -> dict:
        status = self._client.account_status()
        if not status or not status.account:
            raise ValueError("Не удалось получить профиль.")

        account = status.account
        # У аккаунта может быть аватарка
        avatar_url = None
        if getattr(account, "avatar_url", None):
            avatar_url = _format_cover(account.avatar_url, "200x200")

        return {
            "full_name": _as_str(account.full_name or account.display_name),
            "display_name": _as_str(account.display_name),
            "email": _as_str(getattr(account, "login", None)),
            "birthday": _as_str(account.birthday),
            "region": _region_name(account.region),
            "registered_at": _as_str(getattr(account, "registered_at", None)), 
            "avatar_url": avatar_url,
        }

    def get_stream(self, track_id: str, range_header: str = None) -> requests.Response:
        track = self._client.tracks([track_id])[0]
        download_info = track.get_download_info(get_direct_links=True)
        if not download_info or not download_info[0].direct_link:
            raise ValueError("Нет доступной ссылки на mp3")

        headers = {}
        if range_header:
            headers["Range"] = range_header  # Передаем запрос на перемотку

        upstream = requests.get(download_info[0].direct_link, headers=headers, stream=True)
        upstream.raise_for_status()
        return upstream

    def get_wave_tracks(self) -> dict:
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
                "cover_url": _format_cover(track.cover_uri) if getattr(track, "cover_uri", None) else None,
            })
        return {"tracks": tracks, "batch_id": result.batch_id}

    def send_wave_feedback(self, station: str, type_: str, track_id: str = None, batch_id: str = None) -> bool:
        try:
            self._client.rotor_station_feedback(
                station=station, type_=type_, track_id=track_id, batch_id=batch_id
            )
            return True
        except Exception:
            return False

    def get_podcasts(self) -> list[dict]:
        """Получает подкасты с лендинга и преобразует их в DTO."""
        landing = self._client.podcasts()
        if not landing or not landing.podcasts:
            return []

        # landing.podcasts — это список ID, получаем полную информацию
        albums = self._client.albums(landing.podcasts)
        podcasts = []
        for album in albums:
            podcasts.append({
                "id": str(album.id),
                "title": album.title or "Без названия",
                "cover_url": _format_cover(album.cover_uri) if album.cover_uri else None,
            })
        return podcasts

    def get_liked_tracks(self) -> list[dict]:
        """Получает треки из коллекции «Мне нравится»."""
        liked_shorts = self._client.users_likes_tracks()
        if not liked_shorts:
            return []

        # Собираем id треков. У TrackShort поле называется track_id.
        track_ids = []
        for short in liked_shorts:
            track_id = getattr(short, "track_id", None) or getattr(short, "id", None)
            if track_id is not None:
                track_ids.append(str(track_id))

        if not track_ids:
            return []

        # Один запрос за полными треками (а не N запросов по одному)
        full_tracks = self._client.tracks(track_ids)
        if not full_tracks:
            return []

        tracks = []
        for track in full_tracks:
            if not track:
                continue
            tracks.append({
                "id": str(track.id),
                "title": track.title or "Без названия",
                "artist": ", ".join(a.name for a in track.artists) if track.artists else "Unknown",
                "cover_url": _format_cover(track.cover_uri) if getattr(track, "cover_uri", None) else None,
            })
        return tracks
    def remove_liked_track(self, track_id: str) -> bool:
        """Убирает трек из коллекции «Мне нравится»."""
        try:
            self._client.users_likes_tracks_remove(track_id)
            return True
        except Exception:
            return False
    