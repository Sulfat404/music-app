# Yandex Music Web App

Веб-приложение для поиска и прослушивания музыки через Yandex Music API.  
Учебный проект: бэкенд на FastAPI, фронтенд на чистом HTML/CSS/JS, слоистая архитектура.

## 🛠️ Технологии

**Бэкенд:**
- Python 3.10+
- [FastAPI](https://fastapi.tiangolo.com/) — веб-фреймворк
- [Uvicorn](https://www.uvicorn.org/) — ASGI-сервер
- [yandex-music](https://github.com/MarshalX/yandex-music-api) — Python-обёртка над Yandex Music API
- [Pydantic](https://docs.pydantic.dev/) — валидация данных
- [python-dotenv](https://github.com/theskumar/python-dotenv) — загрузка переменных окружения
- [requests](https://requests.readthedocs.io/) — HTTP-клиент для стриминга аудио

**Фронтенд:**
- Чистый HTML5, CSS3, Vanilla JavaScript (без фреймворков)

---

## 🏗️ Архитектура

Клиент-серверное монолитное приложение со слоистой структурой:

```
Браузер (SPA)  ──HTTP/JSON──▶  FastAPI (routers)
                                     │
                                     ▼
                              YandexClient (adapter)
                                     │
                                     ▼
                              yandex_music (lib)
                                     │
                                     ▼
                              Yandex Music API  ──▶  Yandex CDN (mp3)
```

**Слои бэкенда:**

| Слой | Ответственность | Файлы |
|---|---|---|
| HTTP | Приём запросов, валидация, коды ответов | `app/routers/` |
| Integration | Общение с внешним API, изоляция от библиотеки | `app/clients/yandex.py` |
| DTO | Контракты API, валидация ответов | `app/schemas/` |
| DI | Создание зависимостей (клиент Яндекса) | `app/dependencies.py` |
| Config | Загрузка `.env`, пути | `app/config.py` |

**Использованные паттерны:** Adapter, Dependency Injection, DTO.  

---

## 🚀 Запуск

### 1. Клонировать репозиторий

```bash
git clone https://github.com/Sulfat404/yandex-music-web-app.git
cd yandex-music-web-app
```

### 2. Создать виртуальное окружение

```bash
python -m venv venv
```

Активировать:
- **Windows:** `venv\Scripts\activate`
- **macOS/Linux:** `source venv/bin/activate`

### 3. Установить зависимости

```bash
pip install -r requirements.txt
```

### 4. Получить токен Yandex Music

В корне проекта создайте и запустите вспомогательный скрипт:

```bash
python get_token.py
```

Скрипт попросит открыть ссылку и ввести код — это OAuth Device Flow.  
После подтверждения вы получите **access_token** (длинная строка, начинается с `y0_Ag...`).

### 5. Создать `.env`

В корне проекта создайте файл `.env` (без расширения):

```
YANDEX_MUSIC_TOKEN=ваш_токен_сюда
```

> ⚠️ **Никогда не коммитьте `.env` в Git.** Файл уже в `.gitignore`. Если хотите поделиться шаблоном — используйте `.env.example`.

### 6. Запустить сервер

```bash
uvicorn main:app --reload
```

### 7. Открыть в браузере

```
http://127.0.0.1:8000
```

Документация API: `http://127.0.0.1:8000/docs`
