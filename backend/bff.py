import os
import httpx
from fastapi import FastAPI, Request, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI(title="ClaimPilot AI portal gateway")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv(
        "CLIENT_ORIGINS",
        "capacitor://localhost,https://localhost,http://localhost:5173",
    ).split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type"],
)
Instrumentator().instrument(app).expose(app)
origin = os.getenv("API_ORIGIN", "http://localhost:8000")


@app.api_route("/api/{path:path}", methods=["GET", "POST"])
async def gateway(request: Request, path: str):
    if ".." in path or "%" in path or "\\" in path:
        raise HTTPException(400, "Invalid path")
    headers = {
        k: v
        for k, v in request.headers.items()
        if k in {"authorization", "content-type"}
    }
    try:
        async with httpx.AsyncClient(
            base_url=origin, timeout=150, trust_env=False
        ) as client:
            if path == "workspace" and request.method == "GET":
                response = await client.get("/api/auth/me", headers=headers)
                if response.is_success:
                    profile = response.json()
                    return {
                        "profile": profile,
                        "home": {
                            "ADMIN": "/admin",
                            "OFFICER": "/officer",
                            "POLICYHOLDER": "/customer",
                        }[profile["role"]],
                    }
            else:
                response = await client.request(
                    request.method,
                    "/api/" + path,
                    params=request.query_params,
                    headers=headers,
                    content=await request.body(),
                )
    except httpx.HTTPError:
        raise HTTPException(503, "Claim service temporarily unavailable") from None
    return Response(
        response.content,
        response.status_code,
        headers={
            "cache-control": "no-store",
            "content-type": response.headers.get("content-type", "application/json"),
        },
    )
