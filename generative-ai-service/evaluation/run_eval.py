import argparse
import json
import time
from datetime import datetime
from pathlib import Path

from app.services.prompts import BUSINESS_CONSULTANT_PROMPT
from app.services.llm.registry import get_provider, available_models

TEST_SET = Path("data/eval/test_set.json")
RESULTS_DIR = Path("evaluation/results")


def main():
    parser = argparse.ArgumentParser(description="Jalankan test set ke beberapa model.")
    parser.add_argument("--models", nargs="+", default=["gemini-main", "gemini-alt"])
    parser.add_argument("--sleep", type=float, default=4.0,
                        help="jeda antar request (detik) agar tidak kena rate limit")
    args = parser.parse_args()

    unknown = [m for m in args.models if m not in available_models()]
    if unknown:
        raise SystemExit(f"model_key tidak dikenal: {unknown}. Pilihan: {available_models()}")

    cases = json.loads(TEST_SET.read_text(encoding="utf-8"))
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)

    records = []
    for key in args.models:
        _, provider = get_provider(key)
        for case in cases:
            messages = case.get("history", []) + [{"role": "user", "content": case["question"]}]
            record = {
                "case_id": case["id"],
                "category": case["category"],
                "model_key": key,
                "question": case["question"],
            }
            try:
                r = provider.generate(messages, BUSINESS_CONSULTANT_PROMPT)
                record.update(
                    model=r.model, answer=r.text, latency_ms=r.latency_ms,
                    input_tokens=r.input_tokens, output_tokens=r.output_tokens, error=None,
                )
                print(f"[OK]    {key:22} {case['id']}  {r.latency_ms} ms")
            except Exception as e:
                record.update(
                    model=None, answer="", latency_ms=None,
                    input_tokens=None, output_tokens=None,
                    error=f"{type(e).__name__}: {e}",
                )
                print(f"[ERROR] {key:22} {case['id']}  {type(e).__name__}")
            records.append(record)
            time.sleep(args.sleep)

    out = RESULTS_DIR / f"answers_{datetime.now():%Y%m%d_%H%M%S}.json"
    out.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nTersimpan: {out}")


if __name__ == "__main__":
    main()