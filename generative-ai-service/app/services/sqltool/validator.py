import sqlglot
from sqlglot import exp
from sqlglot.errors import SqlglotError

from app import config

ALLOWED_TABLES = {
    "categories", "products", "price_history", "transactions",
    "transaction_items", "stock_movements", "store_profile", "product_insights",
}
# Tabel yang ada di database tapi tidak boleh diakses (dipakai untuk mencegah akal-akalan nama CTE)
SENSITIVE_TABLES = {"users", "audit_logs", "user_guide_progress", "ai_request_logs"}
ALLOWED_SCHEMAS = {"", "public"}

BLOCKED_FUNCS = {
    "set_config", "current_setting", "query_to_xml", "table_to_xml",
    "database_to_xml", "txid_current", "dblink", "dblink_exec",
}
BLOCKED_PREFIXES = ("pg_", "lo_", "dblink")

_QUERY_TYPES = (exp.Select, getattr(exp, "SetOperation", exp.Union))
_FORBIDDEN_NODES = tuple(
    getattr(exp, n) for n in (
        "Insert", "Update", "Delete", "Merge", "Create", "Drop", "Alter",
        "AlterTable", "Command", "Copy", "Into", "Lock",
    ) if hasattr(exp, n)
)


class SQLValidationError(Exception):
    pass


def _func_name(fn) -> str:
    if isinstance(fn, exp.Anonymous):
        return str(fn.name).lower()
    try:
        return fn.sql_name().lower()
    except Exception:
        return fn.key.lower()


def validate_sql(sql: str) -> None:
    sql = (sql or "").strip()
    if not sql:
        raise SQLValidationError("Query kosong.")
    if len(sql) > config.SQL_MAX_CHARS:
        raise SQLValidationError("Query terlalu panjang. Sederhanakan.")

    try:
        statements = [s for s in sqlglot.parse(sql, read="postgres") if s is not None]
    except SqlglotError as e:
        raise SQLValidationError(f"SQL tidak dapat dibaca (sintaks salah): {str(e)[:200]}")

    if len(statements) != 1:
        raise SQLValidationError("Hanya boleh satu statement SQL per panggilan.")
    tree = statements[0]

    if not isinstance(tree, _QUERY_TYPES):
        raise SQLValidationError("Hanya query SELECT yang diizinkan.")
    if tree.find(*_FORBIDDEN_NODES):
        raise SQLValidationError(
            "Query mengandung operasi yang tidak diizinkan (hanya SELECT murni, tanpa INTO/FOR UPDATE)."
        )

    cte_names = {c.alias_or_name.lower() for c in tree.find_all(exp.CTE)}
    clash = cte_names & (ALLOWED_TABLES | SENSITIVE_TABLES)
    if clash:
        raise SQLValidationError(
            f"Nama CTE {sorted(clash)} sama dengan nama tabel. Pakai nama CTE lain."
        )

    for table in tree.find_all(exp.Table):
        if not isinstance(table.this, exp.Identifier):
            continue  # fungsi sebagai tabel (mis. generate_series), diperiksa di bawah
        name = table.name.lower()
        schema = (table.db or "").lower()
        if name in cte_names and not schema:
            continue
        if table.catalog or schema not in ALLOWED_SCHEMAS or name not in ALLOWED_TABLES:
            raise SQLValidationError(
                f"Tabel '{table.sql()}' tidak diizinkan. Tabel yang boleh dipakai: {sorted(ALLOWED_TABLES)}."
            )

    for fn in tree.find_all(exp.Func):
        name = _func_name(fn)
        if name in BLOCKED_FUNCS or name.startswith(BLOCKED_PREFIXES):
            raise SQLValidationError(f"Fungsi '{name}' tidak diizinkan.")