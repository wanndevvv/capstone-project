from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Optional


class ToolLoopAbort(Exception):
    """Dilempar tool_runner untuk menghentikan loop; message akan jadi jawaban ke user."""
    def __init__(self, message: str):
        super().__init__(message)
        self.message = message


@dataclass
class LLMResult:
    text: str
    model: str
    latency_ms: int
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None
    tool_calls: list = field(default_factory=list)
    aborted: bool = False


class LLMProvider(ABC):
    @abstractmethod
    def generate(self, messages, system_prompt, tools=None, tool_runner=None,
                max_tool_rounds: int = 4) -> LLMResult:
        ...