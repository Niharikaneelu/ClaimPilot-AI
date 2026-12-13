import os
import jwt

from datetime import datetime, timedelta, timezone

from dotenv import load_dotenv
from pwdlib import PasswordHash

load_dotenv(".env", encoding="utf-8-sig")

SECRET_KEY = os.environ["JWT_SECRET_KEY"]
ALGORITHM = "HS256"

TOKEN_EXPIRE_MINUTES = int(
    os.getenv(
        "JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
        "60"
    )
)

password_hasher = PasswordHash.recommended()


def hash_password(password: str):

    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str):

    return password_hasher.verify(
        password,
        hashed_password
    )


def create_access_token(user_id: str, role: str):

    now = datetime.now(timezone.utc)

    payload = {
        "sub": user_id,
        "role": role,
        "iat": now,
        "exp": now + timedelta(
            minutes=TOKEN_EXPIRE_MINUTES
        )
    }

    return jwt.encode(
        payload,
        SECRET_KEY,
        algorithm=ALGORITHM
    )


def decode_access_token(token: str):

    return jwt.decode(
        token,
        SECRET_KEY,
        algorithms=[ALGORITHM],
        options={
            "require": ["sub", "iat", "exp"]
        }
    )
