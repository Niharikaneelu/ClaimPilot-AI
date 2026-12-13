import os

import redis
from dotenv import load_dotenv

load_dotenv(".env", encoding="utf-8-sig")

redis_client = redis.Redis.from_url(
    os.getenv(
        "REDIS_URL",
        "redis://127.0.0.1:6379/0"
    ),
    decode_responses=True,
    socket_connect_timeout=2, socket_timeout=3
)
