from pydantic import BaseModel

class PodcastDTO(BaseModel):
    id: str
    title: str
    cover_url: str | None = None

class PodcastsResponse(BaseModel):
    podcasts: list[PodcastDTO]