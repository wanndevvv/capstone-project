from app import config
from .base import LLMProvider, LLMResult
from .gemini import GeminiProvider

# Daftar model/konfigurasi yang bisa dipilih. Tambah entri baru untuk perbandingan.
_FACTORIES = {
    "gemini-main": lambda: GeminiProvider(config.GEMINI_API_KEY, config.GEMINI_MODEL_MAIN, temperature=0.7),
    "gemini-alt": lambda: GeminiProvider(config.GEMINI_API_KEY, config.GEMINI_MODEL_ALT, temperature=0.7),
    # contoh perbandingan konfigurasi: model sama, temperature beda
    "gemini-main-precise": lambda: GeminiProvider(config.GEMINI_API_KEY, config.GEMINI_MODEL_MAIN, temperature=0.2),
}
_cache: dict[str, LLMProvider] = {}


def available_models() -> list[str]:
    return list(_FACTORIES)


def get_provider(key: str | None = None) -> tuple[str, LLMProvider]:
    key = key or config.DEFAULT_MODEL_KEY
    if key not in _FACTORIES:
        raise KeyError(key)
    if key not in _cache:
        _cache[key] = _FACTORIES[key]()
    return key, _cache[key]