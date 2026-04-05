from sql_connection import get_sql_connection


def get_all_products(connection):
    cursor = connection.cursor(dictionary=True)

    query = """
    SELECT products.product_id, products.name, products.unit_id,
           products.price_per_unit, products.stock_quantity, units.unit_name
    FROM products
    INNER JOIN units
    ON products.unit_id = units.unit_id;
    """

    cursor.execute(query)
    response = cursor.fetchall()

    cursor.close()
    return response


def insert_new_product(connection, product):
    cursor = connection.cursor()
    query = ("INSERT INTO products "
             "(name, unit_id, price_per_unit, stock_quantity) "
             "VALUES (%s, %s, %s, %s)")
    data = (
        product["product_name"],
        product["unit_id"],
        product["price_per_unit"],
        product.get("stock_quantity", 0),
    )

    cursor.execute(query, data)
    connection.commit()

    product_id = cursor.lastrowid
    cursor.close()

    return product_id


def delete_product(connection, product_id):
    cursor = connection.cursor()
    query = "DELETE FROM products WHERE product_id = %s"
    cursor.execute(query, (product_id,))
    connection.commit()

    deleted_rows = cursor.rowcount
    cursor.close()

    return deleted_rows


if __name__ == "__main__":
    connection = get_sql_connection()
    print(get_all_products(connection))
