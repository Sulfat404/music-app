from pydantic import BaseModel


class TrackDTO(BaseModel):
    id: str
    title: str
    artist: str


class SearchResponse(BaseModel):
    tracks: list[TrackDTO]