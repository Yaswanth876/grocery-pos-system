import mysql.connector


def get_sql_connection():
    return mysql.connector.connect(
        user="root",
        password="yas@mysql2026",
        host="127.0.0.1",
        database="grocery-store",
        autocommit=True,
    )


def get_sql_connections():
    """Backward-compatible alias for older imports."""
    return get_sql_connection()
