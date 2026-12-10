import os
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL_MAIN = os.getenv("GEMINI_MODEL_MAIN", "gemini-3.6-flash")
GEMINI_MODEL_ALT = os.getenv("GEMINI_MODEL_ALT", "gemini-3.1-flash-lite")
DEFAULT_MODEL_KEY = os.getenv("DEFAULT_MODEL_KEY", "gemini-main")
MAX_HISTORY_MESSAGES = 20  # batasi riwayat agar biaya dan latensi terkendali

DB_PATH = os.getenv("DB_PATH", "data/business.db") # perbaiki ini nanti

JUDGE_MODEL = os.getenv("JUDGE_MODEL", GEMINI_MODEL_MAIN)


DATABASE_URL = os.getenv("DATABASE_URL")
SQL_MAX_ROWS = 50        # baris maksimal yang dikirim ke model
SQL_MAX_REPAIRS = 3      # jatah perbaikan otomatis
SQL_MAX_ROUNDS = 6       # batas total putaran tool per pertanyaan
SQL_TIMEOUT_MS = 5000
SQL_MAX_CHARS = 3000     # panjang maksimal SQL