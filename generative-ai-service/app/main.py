from fastapi import FastAPI
from app.api.routes import router
import logging;

app = FastAPI(title="AI Business Consultant Service")
app.include_router(router)

@app.get("/health")
def health():
    return {"status": "ok"}

logging.basicConfig(level=logging.INFO)