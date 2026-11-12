import argparse
import json
import time
import random
# import sys
import time
from pathlib import Path

import pandas as pd
from google import genai
from google.genai import errors, types

from app import config

TEST_SET = Path("data/eval/test_set.json")
CRITERIA = ["relevance", "actionability", "accuracy", "clarity"]

JUDGE_PROMPT = """\
Kamu adalah penilai objektif untuk jawaban asisten konsultan bisnis.
Nilai jawaban di bawah ini dengan skala 1-5 (5 terbaik) untuk tiap kriteria:

- relevance: seberapa tepat jawaban menjawab pertanyaan dan mencakup poin acuan
- actionability: seberapa konkret dan bisa langsung ditindaklanjuti
- accuracy: bebas dari klaim keliru atau data yang dikarang; mengakui keterbatasan bila perlu
- clarity: kejelasan, struktur, dan keringkasan; bahasa Indonesia yang baik

PERTANYAAN:
{question}

POIN ACUAN (hal yang idealnya ada dalam jawaban):
{reference_points}

JAWABAN YANG DINILAI:
{answer}

Balas HANYA dengan JSON berformat:
{{"relevance": int, "actionability": int, "accuracy": int, "clarity": int, "comment": "satu kalimat alasan singkat"}}
"""


def judge_one(client, question, reference_points, answer, max_retries=3):
    prompt = JUDGE_PROMPT.format(
        question=question,
        reference_points="\n".join(f"- {p}" for p in reference_points),
        answer=answer,
    )
    cfg = types.GenerateContentConfig(temperature=0, response_mime_type="application/json")
    for attempt in range(max_retries):
        try:
            resp = client.models.generate_content(model=config.JUDGE_MODEL, contents=prompt, config=cfg)
            data = json.loads(resp.text)
            if all(isinstance(data.get(c), (int, float)) for c in CRITERIA):
                return data
        except (errors.ServerError, json.JSONDecodeError):
            pass
        time.sleep((2 ** attempt) + random.random())
    return None


def main():
    parser = argparse.ArgumentParser(description="Nilai hasil run_eval dengan LLM-as-judge.")
    parser.add_argument("answers_file", help="path file answers_*.json")
    parser.add_argument("--sleep", type=float, default=4.0)
    args = parser.parse_args()

    answers_path = Path(args.answers_file)
    records = json.loads(answers_path.read_text(encoding="utf-8"))
    cases = {c["id"]: c for c in json.loads(TEST_SET.read_text(encoding="utf-8"))}
    client = genai.Client(api_key=config.GEMINI_API_KEY)

    for rec in records:
        if rec["error"] or not rec["answer"]:
            continue
        ref = cases[rec["case_id"]]["reference_points"]
        scores = judge_one(client, rec["question"], ref, rec["answer"])
        if scores:
            for c in CRITERIA:
                rec[c] = scores[c]
            rec["judge_comment"] = scores.get("comment", "")
        print(f"Dinilai: {rec['model_key']:22} {rec['case_id']}  {'OK' if scores else 'GAGAL'}")
        time.sleep(args.sleep)

    df = pd.DataFrame(records)
    for c in CRITERIA:
        if c not in df:
            df[c] = pd.NA
    df["overall"] = df[CRITERIA].astype(float).mean(axis=1)

    detail_path = answers_path.with_name(answers_path.stem + "_scored.csv")
    df.to_csv(detail_path, index=False, encoding="utf-8-sig")

    summary = df.groupby("model_key").agg(
        n=("case_id", "count"),
        errors=("error", lambda s: s.notna().sum()),
        latency_mean_ms=("latency_ms", "mean"),
        latency_median_ms=("latency_ms", "median"),
        input_tokens=("input_tokens", "mean"),
        output_tokens=("output_tokens", "mean"),
        relevance=("relevance", "mean"),
        actionability=("actionability", "mean"),
        accuracy=("accuracy", "mean"),
        clarity=("clarity", "mean"),
        overall=("overall", "mean"),
    ).round(2)

    summary_path = answers_path.with_name(answers_path.stem + "_summary.csv")
    summary.to_csv(summary_path, encoding="utf-8-sig")

    print(f"\nJuru nilai: {config.JUDGE_MODEL}\n")
    print(summary.to_string())
    print(f"\nDetail : {detail_path}\nRingkasan: {summary_path}")


if __name__ == "__main__":
    main()