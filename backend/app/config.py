"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime settings for VisualForge 3D backend."""

    app_name: str = "VisualForge 3D API"
    app_version: str = "1.0.0"
    environment: Literal["development", "production", "test"] = "development"

    # Database: PostgreSQL in Docker/prod, SQLite fallback for local ARM64 dev without Docker
    database_url: str = "sqlite:///./visualforge.db"

    # AI Provider configuration: "auto" tries OpenAI -> Ollama -> deterministic planner
    ai_provider: Literal["auto", "openai", "ollama", "mock"] = "auto"
    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.1:8b"

    # Storage paths
    upload_dir: str = "./uploads/models"
    cors_origins: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
