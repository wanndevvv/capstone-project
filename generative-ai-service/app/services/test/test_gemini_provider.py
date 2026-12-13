from types import SimpleNamespace

from app.services.llm.gemini import GeminiProvider


def test_generate_calls_gemini_and_returns_text():
    response = SimpleNamespace(text="Hello", usage_metadata=None, function_calls=None)

    class FakeModels:
        def generate_content(self, **kwargs):
            return response

    provider = GeminiProvider(api_key="test-key", model="test-model")
    provider.client = SimpleNamespace(models=FakeModels())

    result = provider.generate([{"role": "user", "content": "Hi"}], "Be helpful")

    assert result.text == "Hello"
    assert result.model == "test-model"
