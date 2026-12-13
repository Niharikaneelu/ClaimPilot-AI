import os
import secrets

os.environ["JWT_SECRET_KEY"] = secrets.token_hex(32)
os.environ["MONGODB_URI"] = "mongodb://127.0.0.1:1"
os.environ["DB_PORT"] = "1"
os.environ["REDIS_URL"] = "redis://127.0.0.1:1"
