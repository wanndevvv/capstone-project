from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional


@dataclass
class LLMResult:
    text: str
    model: str
    latency_ms: int
    input_tokens: Optional[int] = None
    output_tokens: Optional[int] = None


class LLMProvider(ABC):
    @abstractmethod
    def generate(self, messages: list[dict], system_prompt: str) -> LLMResult:
        """messages: [{"role": "user"|"assistant", "content": "..."}]"""