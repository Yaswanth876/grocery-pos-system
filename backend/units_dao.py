def get_units(connection):
    cursor = connection.cursor(dictionary=True)
    query = "SELECT unit_id, unit_name FROM units"
    cursor.execute(query)
    response = cursor.fetchall()
    cursor.close()
    return response


if __name__ == "__main__":
    from sql_connection import get_sql_connection

    connection = get_sql_connection()
    print(get_units(connection))
