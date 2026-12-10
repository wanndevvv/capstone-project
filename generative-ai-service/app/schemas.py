from typing import Literal, Optional
from pydantic import BaseModel, Field


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str

# ini kayanya buat nanti kontrak API dengan backend
class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1)
    history: list[Message] = []
    model_key: Optional[str] = None  # untuk memilih model/konfigurasi


class ChatResponse(BaseModel):
    answer: str
    model_key: str
    model: str
    latency_ms: int
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    tools_used: list[str] = []
    sql_failed: bool = False