import pytest

from app.services.sqltool.validator import SQLValidationError, validate_sql

GOOD = [
    "SELECT COUNT(*) FROM products",
    "SELECT name FROM products WHERE is_active ORDER BY name LIMIT 5;",
    "SELECT * FROM public.products",
    "WITH x AS (SELECT product_id, SUM(quantity) AS q FROM transaction_items GROUP BY 1) SELECT * FROM x",
    "SELECT date_trunc('month', created_at) AS bln, SUM(total_amount) FROM transactions GROUP BY 1",
    "SELECT name FROM products UNION SELECT name FROM categories",
]

BAD = [
    "",
    "DROP TABLE products",
    "DELETE FROM products",
    "UPDATE products SET price = 0",
    "SELECT 1; DROP TABLE products",
    "SELECT * FROM users",
    "SELECT * FROM public.users",
    "SELECT * FROM information_schema.tables",
    "SELECT * FROM pg_catalog.pg_tables",
    "SELECT * INTO newtable FROM products",
    "SELECT pg_sleep(10)",
    "SELECT pg_read_file('/etc/passwd')",
    "SELECT set_config('role', 'postgres', false)",
    "WITH users AS (SELECT * FROM users) SELECT * FROM users",
    "WITH d AS (DELETE FROM products RETURNING *) SELECT * FROM d",
    "EXPLAIN ANALYZE SELECT * FROM products",
]


@pytest.mark.parametrize("sql", GOOD)
def test_good_queries_pass(sql):
    validate_sql(sql)


@pytest.mark.parametrize("sql", BAD)
def test_bad_queries_rejected(sql):
    with pytest.raises(SQLValidationError):
        validate_sql(sql)