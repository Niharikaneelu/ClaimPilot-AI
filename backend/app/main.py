from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.app.api.claims import router as claims_router

app = FastAPI(
    title="ClaimPilot AI",
    description="Agentic AI-powered insurance claim processing system",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(claims_router)


@app.get("/")
def root():
    return {
        "application": "ClaimPilot AI",
        "status": "running",
        "version": "0.1.0"
    }


@app.get("/health")
def health_check():
    return {"status": "healthy"}

from backend.app.api.analysis import router as analysis_router

app.include_router(analysis_router)

from backend.app.api.documents import router as documents_router

app.include_router(documents_router)

from backend.app.api.reassessment import router as reassessment_router

app.include_router(reassessment_router)

from backend.app.api.review import router as review_router

app.include_router(review_router)

from backend.app.api.auth import router as auth_router

app.include_router(auth_router)

from backend.app.api.policies import router as policies_router

app.include_router(policies_router)

from backend.app.api.recommendations import router as recommendations_router

app.include_router(recommendations_router)

from backend.app.api.advisor import router as advisor_router

app.include_router(advisor_router)

from backend.app.api.admin import router as admin_router

app.include_router(admin_router)

from prometheus_fastapi_instrumentator import Instrumentator

Instrumentator().instrument(app).expose(app)


from fastapi.responses import JSONResponse
from redis.exceptions import RedisError

@app.exception_handler(RedisError)
async def redis_unavailable(request, exc):
    return JSONResponse(status_code=503, content={"detail":"Processing temporarily unavailable. Retry shortly."})
