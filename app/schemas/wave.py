from pydantic import BaseModel
from app.schemas.track import TrackDTO

class WaveTracksResponse(BaseModel):
    tracks: list[TrackDTO]
    batch_id: str | None = None