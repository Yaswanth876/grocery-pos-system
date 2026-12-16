import os
import ssl

import mysql.connector


def get_sql_connection():
    host = os.environ["MYSQL_HOST"]
    options = {}
    if host not in ("localhost", "127.0.0.1", "::1"):
        ca = os.getenv("MYSQL_SSL_CA") or ssl.get_default_verify_paths().cafile
        if not ca:
            raise RuntimeError("Configure MYSQL_SSL_CA for this system.")
        options.update(ssl_ca=ca, ssl_verify_cert=True, ssl_verify_identity=True)

    return mysql.connector.connect(
        host=host,
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.environ["MYSQL_USER"],
        password=os.environ["MYSQL_PASSWORD"],
        database=os.environ["MYSQL_DATABASE"],
        connection_timeout=8,
        autocommit=True,
        **options,
    )


def get_sql_connections():
    """Backward-compatible alias for older imports."""
    return get_sql_connection()
