from pydantic_settings import BaseSettings
from pydantic import ConfigDict

class Settings(BaseSettings):
    # Application Settings
    SECRET_KEY: str = "GENERATE_YOUR_OWN_SECRET_KEY_MIN_32_CHARS_HERE_12345"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    
    # Database Settings
    POSTGRES_USER: str = "team_chat_user"
    POSTGRES_PASSWORD: str = "TeamChat_SecurePass123!"
    POSTGRES_DB: str = "team_chat_db"
    POSTGRES_HOST: str = "chat_postgres"
    POSTGRES_PORT: int = 5432
    
    @property
    def DATABASE_URL(self) -> str:
        return f"postgresql://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
    
    model_config = ConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra='ignore'
    )

settings = Settings()