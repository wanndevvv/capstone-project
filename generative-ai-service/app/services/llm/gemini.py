import time
import random

from google import genai
from google.genai import errors, types

from .base import LLMProvider, LLMResult


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: str, model: str, temperature: float = 0.7, max_retries: int = 3):
        self.client = genai.Client(api_key=api_key)
        self.model = model
        self.temperature = temperature
        self.max_retries = max_retries

    def generate(self, messages: list[dict], system_prompt: str) -> LLMResult:
        contents = [
            types.Content(
                role="model" if m["role"] == "assistant" else "user",
                parts=[types.Part(text=m["content"])],
            )
            for m in messages
        ]
        config = types.GenerateContentConfig(
            system_instruction=system_prompt,
            temperature=self.temperature,
        )

        start = time.perf_counter()
        for attempt in range(self.max_retries):
            try:
                resp = self.client.models.generate_content(
                    model=self.model, contents=contents, config=config
                )
                break
            except errors.ServerError:
                if attempt == self.max_retries - 1:
                    raise
                time.sleep((2 ** attempt) + random.random())
        latency = int((time.perf_counter() - start) * 1000)

        usage = resp.usage_metadata
        return LLMResult(
            text=resp.text or "",
            model=self.model,
            latency_ms=latency,
            input_tokens=getattr(usage, "prompt_token_count", None),
            output_tokens=getattr(usage, "candidates_token_count", None),
        )