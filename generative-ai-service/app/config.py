import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL_MAIN = os.getenv("GEMINI_MODEL_MAIN", "gemini-3.6-flash")
GEMINI_MODEL_ALT = os.getenv("GEMINI_MODEL_ALT", "gemini-3.1-flash-lite")
DEFAULT_MODEL_KEY = os.getenv("DEFAULT_MODEL_KEY", "gemini-main")
MAX_HISTORY_MESSAGES = 20  # batasi riwayat agar biaya dan latensi terkendali

JUDGE_MODEL = os.getenv("JUDGE_MODEL", GEMINI_MODEL_MAIN)