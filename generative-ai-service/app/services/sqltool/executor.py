import datetime
import decimal
import uuid

import psycopg
from psycopg import errors as pg_errors
from psycopg.rows import dict_row

from app import config


class SQLExecutionError(Exception):
    """Error yang bisa diperbaiki model (kolom salah, sintaks, timeout, dll.)."""


class DatabaseUnavailable(Exception):
    """Masalah infrastruktur (koneksi putus). Bukan salah model."""


def _clean(v):
    if v is None or isinstance(v, (bool, int, float)):
        return v
    if isinstance(v, decimal.Decimal):
        return int(v) if v == v.to_integral_value() else float(v)
    if isinstance(v, (datetime.datetime, datetime.date)):
        return v.isoformat()
    if isinstance(v, uuid.UUID):
        return str(v)
    if isinstance(v, str):
        return v if len(v) <= 300 else v[:300] + "…"
    return str(v)


def _describe(e: psycopg.Error) -> str:
    diag = getattr(e, "diag", None)
    msg = (diag.message_primary if diag and diag.message_primary else str(e)).strip()
    hint = diag.message_hint if diag and diag.message_hint else None
    return f"Error PostgreSQL: {msg}" + (f" (Petunjuk: {hint})" if hint else "")


def execute_select(sql: str) -> dict:
    sql = sql.strip()
    while sql.endswith(";"):
        sql = sql[:-1].rstrip()
    # Dibungkus dengan LIMIT n+1 untuk mendeteksi hasil yang terpotong.
    # Baris baru sebelum ")" mencegah komentar "--" di akhir query menelan kurung penutup.
    wrapped = f"SELECT * FROM (\n{sql}\n) AS _q LIMIT {config.SQL_MAX_ROWS + 1}"

    try:
        with psycopg.connect(config.DATABASE_URL, connect_timeout=5, row_factory=dict_row) as conn:
            conn.read_only = True
            with conn.cursor() as cur:
                cur.execute(f"SET LOCAL statement_timeout = {int(config.SQL_TIMEOUT_MS)}")
                cur.execute("SET LOCAL TIME ZONE 'Asia/Jakarta'")
                cur.execute(wrapped)
                rows = cur.fetchall()
                columns = [c.name for c in cur.description]
    except pg_errors.QueryCanceled:
        raise SQLExecutionError(
            f"Query melebihi batas waktu {config.SQL_TIMEOUT_MS // 1000} detik. "
            "Sederhanakan query atau persempit rentang tanggal."
        )
    except psycopg.OperationalError as e:
        raise DatabaseUnavailable(str(e))
    except psycopg.Error as e:
        raise SQLExecutionError(_describe(e))

    truncated = len(rows) > config.SQL_MAX_ROWS
    rows = rows[: config.SQL_MAX_ROWS]
    return {
        "columns": columns,
        "rows": [{k: _clean(v) for k, v in r.items()} for r in rows],
        "row_count": len(rows),
        "truncated": truncated,
    }