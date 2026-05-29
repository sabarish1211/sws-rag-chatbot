from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    groq_api_key: str
    groq_model: str = "llama3-8b-8192"
    chroma_db_path: str = "./chroma_db"
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    top_k_chunks: int = 5
    collection_name: str = "sws_ai_docs"

    class Config:
        env_file = ".env"


settings = Settings()
