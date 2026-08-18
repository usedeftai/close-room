from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 14
    postmark_server_token: str
    postmark_from_email: str
    anthropic_api_key: str
    xai_api_key: str
    xai_base_url: str = "https://api.x.ai/v1"
    frontend_base_url: str = "http://localhost:5173"
    cors_allowed_origins: list[str] = ["http://localhost:5173"]

    model_config = SettingsConfigDict(env_file=".env", env_prefix="CLOSEROOM_")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
