import logging

from fastapi import APIRouter, HTTPException
from google.genai import errors

from app import config
from app.schemas import ChatRequest, ChatResponse
from app.services.prompts import BUSINESS_CONSULTANT_PROMPT
from app.services.llm.registry import get_provider, available_models

from app.services.prompts import build_system_prompt
from app.services.sqltool.tool import SQLTool, RUN_SQL_DECLARATION

log = logging.getLogger(__name__)
router = APIRouter()


@router.get("/models")
def list_models():
    return {"default": config.DEFAULT_MODEL_KEY, "available": available_models()}


@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    try:
        key, provider = get_provider(req.model_key)
    except KeyError:
        raise HTTPException(400, f"model_key tidak dikenal. Pilihan: {available_models()}")

    history = [m.model_dump() for m in req.history][-config.MAX_HISTORY_MESSAGES:]
    messages = history + [{"role": "user", "content": req.message}]

    try:
        result = provider.generate(
            messages,
            build_system_prompt(),
            tools=[RUN_SQL_DECLARATION],
            tool_runner=SQLTool(),               # instance baru tiap request
            max_tool_rounds=config.SQL_MAX_ROUNDS,
        )
    except errors.ServerError:
        raise HTTPException(503, "Layanan AI sedang sibuk, coba lagi sebentar.")
    except errors.ClientError as e:
        log.error("Gemini ClientError (%s): %s", e.code, e)
        raise HTTPException(e.code, "Permintaan ke model gagal.")

    return ChatResponse(
        answer=result.text,
        model_key=key,
        model=result.model,
        latency_ms=result.latency_ms,
        input_tokens=result.input_tokens,
        output_tokens=result.output_tokens,
        tools_used=[c["name"] for c in result.tool_calls],
        sql_failed=result.aborted,
    )