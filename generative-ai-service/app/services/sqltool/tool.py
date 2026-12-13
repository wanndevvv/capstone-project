import logging

from app import config
from app.services.llm.base import ToolLoopAbort
from .executor import DatabaseUnavailable, SQLExecutionError, execute_select
from .validator import SQLValidationError, validate_sql

log = logging.getLogger("sqltool")

RUN_SQL_DECLARATION = {
    "name": "run_sql",
    "description": (
        "Menjalankan SATU query SQL SELECT (PostgreSQL) pada database toko dan mengembalikan "
        f"hasilnya (maksimal {config.SQL_MAX_ROWS} baris). Gunakan untuk setiap pertanyaan yang "
        "butuh data penjualan, stok, produk, harga, atau insight. Jika hasilnya berupa error, "
        "perbaiki query berdasarkan pesan error lalu panggil lagi."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "sql": {
                "type": "string",
                "description": "Satu statement SELECT PostgreSQL, tanpa titik koma di akhir.",
            }
        },
        "required": ["sql"],
    },
}

FRIENDLY_FAILURE = (
    "Maaf, aku belum berhasil mengambil data itu dari database setelah beberapa kali mencoba. "
    "Coba tanyakan dengan lebih spesifik (misalnya sebutkan periode atau nama produknya), "
    "atau coba lagi sebentar lagi."
)
DB_DOWN = "Maaf, saat ini aku tidak bisa mengakses database. Silakan coba lagi beberapa saat lagi."


class SQLTool:
    """Buat SATU instance per request: menyimpan hitungan error untuk self-healing."""

    def __init__(self):
        self.failures = 0   # error beruntun sejak query terakhir yang sukses
        self.attempts = []  # catatan semua percobaan (berguna untuk evaluasi)

    def __call__(self, name: str, args: dict) -> dict:
        if name != "run_sql":
            return {"error": f"Fungsi '{name}' tidak ada. Gunakan run_sql."}

        sql = str(args.get("sql", ""))
        try:
            validate_sql(sql)
            result = execute_select(sql)
        except (SQLValidationError, SQLExecutionError) as e:
            self.failures += 1
            self.attempts.append({"sql": sql, "ok": False, "error": str(e)})
            log.info("SQL gagal (%d/%d): %s | %s", self.failures, config.SQL_MAX_REPAIRS + 1, sql, e)
            if self.failures > config.SQL_MAX_REPAIRS:
                raise ToolLoopAbort(FRIENDLY_FAILURE)
            return {
                "error": str(e),
                "repairs_left": config.SQL_MAX_REPAIRS - self.failures + 1,
                "instruction": "Perbaiki query berdasarkan error ini. Jangan kirim query yang sama.",
            }
        except DatabaseUnavailable as e:
            log.error("Database tidak tersedia: %s", e)
            raise ToolLoopAbort(DB_DOWN)

        self.failures = 0
        self.attempts.append({"sql": sql, "ok": True, "rows": result["row_count"]})
        log.info("SQL sukses (%d baris): %s", result["row_count"], sql)
        return result