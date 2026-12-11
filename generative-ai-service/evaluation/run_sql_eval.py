import argparse
import json
import sys
import time
from datetime import datetime
from pathlib import Path

from google.genai import errors

from app import config
from app.services.llm.registry import available_models, get_provider
from app.services.prompts import build_system_prompt
from app.services.sqltool.executor import execute_select
from app.services.sqltool.tool import RUN_SQL_DECLARATION, SQLTool
from app.services.sqltool.validator import validate_sql

TEST_SET = Path("data/eval/sql_test_set.json")
RESULTS_DIR = Path("evaluation/results")


def preflight(cases):
    """Jalankan semua SQL acuan. Berhenti jika ada yang rusak, peringatkan jika hasilnya kosong."""
    gold, problems, warnings = {}, [], []
    for c in cases:
        if c["expect"] != "data":
            continue
        try:
            validate_sql(c["gold_sql"])
            res = execute_select(c["gold_sql"])
        except Exception as e:
            problems.append(f"{c['id']}: SQL acuan gagal -> {type(e).__name__}: {e}")
            continue
        gold[c["id"]] = res
        values = [v for row in res["rows"] for v in row.values()]
        empty = res["row_count"] == 0 or all(v in (0, None) for v in values)
        if empty and not c.get("allow_empty"):
            warnings.append(f"{c['id']}: hasil acuan kosong/0, kasus ini kurang bermakna "
                            "(periksa data atau ubah pertanyaannya)")
    for w in warnings:
        print("PERINGATAN:", w)
    if problems:
        print("\n".join(["", *problems]))
        sys.exit("Perbaiki SQL acuan di atas dulu.")
    return gold


def generate_with_backoff(provider, messages, system_prompt):
    for attempt in range(3):
        try:
            return provider.generate(
                messages, system_prompt,
                tools=[RUN_SQL_DECLARATION],
                tool_runner=SQLTool(),                 # instance baru tiap percobaan
                max_tool_rounds=config.SQL_MAX_ROUNDS,
            )
        except errors.ClientError as e:
            if e.code == 429 and attempt < 2:
                wait = 30 * (attempt + 1)
                print(f"    kena rate limit, tunggu {wait} detik...")
                time.sleep(wait)
                continue
            raise


def main():
    ap = argparse.ArgumentParser(description="Evaluasi text-to-SQL.")
    ap.add_argument("--models", nargs="+", default=["gemini-main", "gemini-alt"])
    ap.add_argument("--sleep", type=float, default=4.0, help="jeda antar pertanyaan (detik)")
    ap.add_argument("--repeat", type=int, default=1, help="ulangi seluruh set N kali")
    ap.add_argument("--ids", nargs="+", help="jalankan hanya id tertentu (untuk debugging)")
    args = ap.parse_args()

    unknown = [m for m in args.models if m not in available_models()]
    if unknown:
        sys.exit(f"model_key tidak dikenal: {unknown}. Pilihan: {available_models()}")

    cases = json.loads(TEST_SET.read_text(encoding="utf-8"))
    if args.ids:
        cases = [c for c in cases if c["id"] in args.ids]
    gold = preflight(cases)

    system_prompt = build_system_prompt()
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    out = RESULTS_DIR / f"sql_answers_{datetime.now():%Y%m%d_%H%M%S}.json"
    print(f"Hasil disimpan bertahap ke: {out}\n")

    records = []
    for run in range(1, args.repeat + 1):
        for key in args.models:
            _, provider = get_provider(key)
            for case in cases:
                messages = case.get("history", []) + [{"role": "user", "content": case["question"]}]
                rec = {
                    "run": run, "case_id": case["id"], "category": case["category"],
                    "expect": case["expect"], "ordered": case.get("ordered", False),
                    "model_key": key, "question": case["question"],
                    "gold_sql": case.get("gold_sql"), "gold": gold.get(case["id"]),
                }
                try:
                    r = generate_with_backoff(provider, messages, system_prompt)
                    rec.update(
                        model=r.model, answer=r.text, aborted=r.aborted, tool_calls=r.tool_calls,
                        latency_ms=r.latency_ms, input_tokens=r.input_tokens,
                        output_tokens=r.output_tokens, error=None,
                    )
                    print(f"[OK]    run{run} {key:20} {case['id']}  {r.latency_ms} ms  "
                        f"{len(r.tool_calls)} panggilan{'  (ABORT)' if r.aborted else ''}")
                except Exception as e:
                    rec.update(
                        model=None, answer="", aborted=False, tool_calls=[],
                        latency_ms=None, input_tokens=None, output_tokens=None,
                        error=f"{type(e).__name__}: {e}",
                    )
                    print(f"[ERROR] run{run} {key:20} {case['id']}  {type(e).__name__}")
                records.append(rec)
                out.write_text(json.dumps(records, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
                time.sleep(args.sleep)

    print(f"\nSelesai. Lanjut menilai:\n  python -m evaluation.score_sql {out}")


if __name__ == "__main__":
    main()