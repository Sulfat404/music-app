from pydantic import BaseModel


class ProfileDTO(BaseModel):
    full_name: str
    display_name: str
    email: str
    birthday: str
    region: str
    registered_at: str
    avatar_url: str | None = None
