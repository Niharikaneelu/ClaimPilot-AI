import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv(".env", encoding="utf-8-sig")

mongo_client = MongoClient(
    os.environ["MONGODB_URI"],
    serverSelectionTimeoutMS=5000,
    tz_aware=True
)

mongo_db = mongo_client[
    os.getenv("MONGODB_DB", "claimpilot_ai")
]
