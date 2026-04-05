from datetime import datetime
from decimal import Decimal, InvalidOperation
from sql_connection import get_sql_connection

TOTAL_TOLERANCE = Decimal("0.01")


def _to_decimal(value, field_name):
    if isinstance(value, bool):
        raise ValueError(f"{field_name} must be a valid number.")
    try:
        return Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError) as error:
        raise ValueError(f"{field_name} must be a valid number.") from error


def _get_order_items(order):
    items = order.get("items")
    legacy_items = order.get("order_details")

    if items is not None and legacy_items is not None:
        raise ValueError("Provide either 'items' or 'order_details', not both.")

    if items is None:
        items = legacy_items

    if not isinstance(items, list) or not items:
        raise ValueError("Field 'items' must be a non-empty list.")

    return items


def _validate_order_item(item, item_index):
    if not isinstance(item, dict):
        raise ValueError(f"Order item at index {item_index} must be an object.")

    try:
        product_id = int(item["product_id"])
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError(f"Invalid or missing product_id for item at index {item_index}.") from error

    if product_id <= 0:
        raise ValueError(f"product_id must be greater than 0 for item at index {item_index}.")

    raw_quantity = item.get("quantity")
    if isinstance(raw_quantity, bool):
        raise ValueError(f"Invalid quantity for item at index {item_index}.")

    try:
        quantity = int(raw_quantity)
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError(f"Invalid or missing quantity for item at index {item_index}.") from error

    if isinstance(raw_quantity, float) and not raw_quantity.is_integer():
        raise ValueError(f"Quantity must be an integer for item at index {item_index}.")

    if quantity <= 0:
        raise ValueError(f"Quantity must be greater than 0 for item at index {item_index}.")

    provided_total_price = None
    if "total_price" in item and item["total_price"] is not None:
        provided_total_price = _to_decimal(
            item["total_price"],
            f"total_price for item at index {item_index}"
        )
        if provided_total_price < 0:
            raise ValueError(f"total_price cannot be negative for item at index {item_index}.")

    return product_id, quantity, provided_total_price


def insert_order(connection, order):
    write_cursor = None
    read_cursor = None
    transaction_started = False

    try:
        if not isinstance(order, dict):
            raise ValueError("Order payload must be a JSON object.")

        customer_name = str(order.get("customer_name", "")).strip()
        if not customer_name:
            raise ValueError("Missing required field: customer_name")

        if "grand_total" not in order:
            raise ValueError("Missing required field: grand_total")
        requested_grand_total = _to_decimal(order["grand_total"], "grand_total")
        if requested_grand_total < 0:
            raise ValueError("grand_total cannot be negative.")

        items = _get_order_items(order)

        write_cursor = connection.cursor()
        read_cursor = connection.cursor(dictionary=True)

        # Recover gracefully if the shared connection is already in an open transaction.
        if connection.in_transaction:
            connection.rollback()

        connection.start_transaction()
        transaction_started = True

        order_query = ("INSERT INTO orders "
                       "(customer_name, total, datetime) "
                       "VALUES (%s, %s, %s)")
        order_data = (customer_name, float(requested_grand_total), datetime.now())
        write_cursor.execute(order_query, order_data)
        order_id = write_cursor.lastrowid

        stock_query = "SELECT stock_quantity, price_per_unit FROM products WHERE product_id = %s FOR UPDATE"
        order_details_query = ("INSERT INTO order_details "
                               "(order_id, product_id, quantity, total_price) "
                               "VALUES (%s, %s, %s, %s)")
        update_stock_query = ("UPDATE products "
                              "SET stock_quantity = stock_quantity - %s "
                              "WHERE product_id = %s")
        update_order_total_query = "UPDATE orders SET total = %s WHERE order_id = %s"

        calculated_total = Decimal("0")

        for item_index, item in enumerate(items):
            product_id, quantity, provided_total_price = _validate_order_item(item, item_index)

            read_cursor.execute(stock_query, (product_id,))
            product_row = read_cursor.fetchone()
            if product_row is None:
                raise ValueError(f"Product with id {product_id} does not exist.")

            available_stock = _to_decimal(
                product_row["stock_quantity"],
                f"stock_quantity for product_id {product_id}"
            )
            required_quantity = Decimal(quantity)
            if available_stock < required_quantity:
                raise ValueError(
                    f"Insufficient stock for product_id {product_id}. "
                    f"Requested {quantity}, available {available_stock}."
                )

            unit_price = _to_decimal(
                product_row["price_per_unit"],
                f"price_per_unit for product_id {product_id}"
            )
            line_total = unit_price * required_quantity
            calculated_total += line_total

            if provided_total_price is not None and abs(provided_total_price - line_total) > TOTAL_TOLERANCE:
                raise ValueError(
                    f"Line total mismatch for product_id {product_id}. "
                    f"Expected {line_total}, received {provided_total_price}."
                )

            write_cursor.execute(order_details_query, (order_id, product_id, quantity, float(line_total)))
            write_cursor.execute(update_stock_query, (quantity, product_id))
            if write_cursor.rowcount != 1:
                raise RuntimeError(f"Failed to update stock for product_id {product_id}.")

        if abs(calculated_total - requested_grand_total) > TOTAL_TOLERANCE:
            raise ValueError(
                f"Grand total mismatch. Expected {calculated_total}, "
                f"received {requested_grand_total}."
            )

        write_cursor.execute(update_order_total_query, (float(calculated_total), order_id))

        connection.commit()
        return order_id

    except Exception:
        if transaction_started:
            connection.rollback()
        raise
    finally:
        if read_cursor is not None:
            read_cursor.close()
        if write_cursor is not None:
            write_cursor.close()


def get_order_details(connection, order_id):
    cursor = connection.cursor(dictionary=True)
    query = ("SELECT order_details.order_id, order_details.quantity, order_details.total_price, "
             "products.name AS product_name, products.price_per_unit "
             "FROM order_details "
             "LEFT JOIN products ON order_details.product_id = products.product_id "
             "WHERE order_details.order_id = %s")

    data = (order_id,)

    cursor.execute(query, data)
    records = cursor.fetchall()
    cursor.close()

    return records


def get_all_orders(connection):
    cursor = connection.cursor(dictionary=True)
    query = "SELECT order_id, customer_name, total, datetime FROM orders"
    cursor.execute(query)
    response = cursor.fetchall()

    cursor.close()

    for record in response:
        if isinstance(record["datetime"], datetime):
            record["datetime"] = record["datetime"].isoformat()
        record["order_details"] = get_order_details(connection, record["order_id"])

    return response


if __name__ == "__main__":
    connection = get_sql_connection()
    print(get_all_orders(connection))
