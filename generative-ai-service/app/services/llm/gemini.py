import time
import random

from google import genai
from google.genai import errors, types

from .base import LLMProvider, LLMResult, ToolLoopAbort


class GeminiProvider(LLMProvider):
    def __init__(self, api_key: str, model: str, temperature: float = 0.7, max_retries: int = 3):
        self.client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta"),
        )
        self.model = model
        self.temperature = temperature
        self.max_retries = max_retries

    def _call(self, contents, config):
        for attempt in range(self.max_retries):
            try:
                return self.client.models.generate_content(
                    model=self.model, contents=contents, config=config
                )
            except errors.ServerError:
                if attempt == self.max_retries - 1:
                    raise
                time.sleep((2 ** attempt) + random.random())

    def generate(self, messages, system_prompt, tools=None, tool_runner=None, max_tool_rounds=4):
        contents = [
            types.Content(
                role="model" if m["role"] == "assistant" else "user",
                parts=[types.Part(text=m["content"])],
            )
            for m in messages
        ]

        use_tools = bool(tools and tool_runner)
        cfg = {"system_instruction": system_prompt, "temperature": self.temperature}
        if use_tools:
            cfg["tools"] = [types.Tool(function_declarations=tools)]
            cfg["automatic_function_calling"] = types.AutomaticFunctionCallingConfig(disable=True)
        config = types.GenerateContentConfig(**cfg)

        start = time.perf_counter()
        in_tok = out_tok = 0
        tool_calls = []
        text = ""
        aborted = False

        for _ in range(max_tool_rounds + 1):
            resp = self._call(contents, config)
            usage = resp.usage_metadata
            in_tok += getattr(usage, "prompt_token_count", 0) or 0
            out_tok += getattr(usage, "candidates_token_count", 0) or 0

            calls = resp.function_calls if use_tools else None
            if not calls:
                text = resp.text or ""
                break

            contents.append(resp.candidates[0].content)  # apa adanya (thought signature)
            parts = []
            for fc in calls:
                args = dict(fc.args or {})
                try:
                    result = tool_runner(fc.name, args)
                except ToolLoopAbort as stop:
                    tool_calls.append({"name": fc.name, "args": args, "result": {"error": stop.message}})
                    text, aborted = stop.message, True
                    break
                tool_calls.append({"name": fc.name, "args": args, "result": result})
                parts.append(types.Part.from_function_response(
                    name=fc.name, response={"result": result}
                ))
            if aborted:
                break
            contents.append(types.Content(role="user", parts=parts))
        else:
            text = ("Maaf, aku belum berhasil mengambil data yang dibutuhkan. "
                    "Coba ajukan pertanyaannya dengan lebih spesifik.")

        return LLMResult(
            text=text,
            model=self.model,
            latency_ms=int((time.perf_counter() - start) * 1000),
            input_tokens=in_tok,
            output_tokens=out_tok,
            tool_calls=tool_calls,
            aborted=aborted,
        )