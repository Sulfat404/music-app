from pydantic import BaseModel

class TrackDTO(BaseModel):
    id: str
    title: str
    artist: str
    cover_url: str | None = None

class SearchResponse(BaseModel):
    tracks: list[TrackDTO]

class LikedTracksResponse(BaseModel):
    tracks: list[TrackDTO]