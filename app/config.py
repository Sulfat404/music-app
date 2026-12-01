import os
from pathlib import Path
from dotenv import load_dotenv

# .env лежит в корне проекта, рядом с main.py
BASE_DIR = Path(__file__).parent.parent
load_dotenv(dotenv_path=BASE_DIR / ".env")

YANDEX_MUSIC_TOKEN = os.getenv("YANDEX_MUSIC_TOKEN")
if not YANDEX_MUSIC_TOKEN:
    raise ValueError("Токен не найден. Проверьте файл .env")

STATIC_DIR = BASE_DIR / "static"