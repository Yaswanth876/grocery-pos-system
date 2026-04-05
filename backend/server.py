from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector

import orders_dao
import products_dao
import units_dao
from sql_connection import get_sql_connection

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})


def success_response(data, status_code=200):
    return jsonify({
        "status": "success",
        "data": data
    }), status_code


def error_response(message, status_code=400):
    return jsonify({
        "status": "error",
        "error": message
    }), status_code


def get_connection():
    try:
        return get_sql_connection()
    except mysql.connector.Error as error:
        # Keep API process alive even when DB is unavailable.
        raise RuntimeError(f"Database connection failed: {error}") from error


def get_json_payload():
    payload = request.json
    if payload is None:
        raise ValueError("Request body must be valid JSON.")
    if not isinstance(payload, dict):
        raise ValueError("JSON body must be an object.")
    return payload


def validate_required_fields(payload, required_fields):
    missing_fields = [field for field in required_fields if field not in payload]
    if missing_fields:
        missing = ", ".join(missing_fields)
        raise ValueError(f"Missing required field(s): {missing}")


@app.route("/getunits", methods=["GET"])
@app.route("/getUOM", methods=["GET"])
def get_units():
    connection = None
    try:
        connection = get_connection()
        units = units_dao.get_units(connection)
        return success_response(units)
    except RuntimeError as error:
        return error_response(str(error), 503)
    except Exception as error:
        return error_response(f"Failed to fetch units: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


@app.route("/getProducts", methods=["GET"])
def get_products():
    connection = None
    try:
        connection = get_connection()
        products = products_dao.get_all_products(connection)
        return success_response(products)
    except RuntimeError as error:
        return error_response(str(error), 503)
    except Exception as error:
        return error_response(f"Failed to fetch products: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


@app.route("/insertProduct", methods=["POST"])
def insert_product():
    connection = None
    try:
        connection = get_connection()
        payload = get_json_payload()
        validate_required_fields(payload, ["product_name", "unit_id", "price_per_unit", "stock_quantity"])

        payload["product_name"] = str(payload.get("product_name", "")).strip()
        if not payload["product_name"]:
            return error_response("Field 'product_name' cannot be empty", 400)

        try:
            payload["unit_id"] = int(payload["unit_id"])
            payload["stock_quantity"] = int(payload["stock_quantity"])
            payload["price_per_unit"] = float(payload["price_per_unit"])
        except (TypeError, ValueError):
            return error_response("Fields 'unit_id', 'stock_quantity', and 'price_per_unit' must be valid numbers", 400)

        if payload["unit_id"] <= 0:
            return error_response("Field 'unit_id' must be greater than 0", 400)

        if payload["stock_quantity"] < 0:
            return error_response("Field 'stock_quantity' cannot be negative", 400)

        if payload["price_per_unit"] < 0:
            return error_response("Field 'price_per_unit' cannot be negative", 400)

        product_id = products_dao.insert_new_product(connection, payload)
        return success_response({"product_id": product_id}, 201)
    except RuntimeError as error:
        return error_response(str(error), 503)
    except ValueError as error:
        return error_response(str(error), 400)
    except Exception as error:
        return error_response(f"Failed to create product: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


@app.route("/getAllOrders", methods=["GET"])
def get_all_orders():
    connection = None
    try:
        connection = get_connection()
        orders = orders_dao.get_all_orders(connection)
        return success_response(orders)
    except RuntimeError as error:
        return error_response(str(error), 503)
    except Exception as error:
        return error_response(f"Failed to fetch orders: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


@app.route("/insertOrder", methods=["POST"])
def insert_order():
    connection = None
    try:
        connection = get_connection()
        payload = get_json_payload()
        validate_required_fields(payload, ["customer_name", "grand_total"])

        has_items = "items" in payload
        has_order_details = "order_details" in payload

        if not has_items and not has_order_details:
            return error_response("Missing required field: provide 'items' or 'order_details'", 400)

        if has_items and has_order_details:
            return error_response("Provide either 'items' or 'order_details', not both", 400)

        order_items = payload.get("items") if has_items else payload.get("order_details")
        if not isinstance(order_items, list):
            return error_response("Field 'items' or 'order_details' must be an array", 400)

        order_id = orders_dao.insert_order(connection, payload)
        return success_response({"order_id": order_id}, 201)
    except RuntimeError as error:
        return error_response(str(error), 503)
    except ValueError as error:
        return error_response(str(error), 400)
    except Exception as error:
        return error_response(f"Failed to create order: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


@app.route("/deleteProduct", methods=["POST"])
def delete_product():
    connection = None
    try:
        connection = get_connection()
        payload = get_json_payload()
        product_id = payload.get("product_id")

        if product_id is None:
            return error_response("Missing required field: product_id", 400)

        try:
            product_id = int(product_id)
        except (TypeError, ValueError):
            return error_response("Field 'product_id' must be an integer", 400)

        deleted_rows = products_dao.delete_product(connection, product_id)
        if deleted_rows == 0:
            return error_response(f"Product with id {product_id} does not exist", 404)

        return success_response({
            "message": "Product deleted successfully",
            "product_id": product_id
        })
    except RuntimeError as error:
        return error_response(str(error), 503)
    except ValueError as error:
        return error_response(str(error), 400)
    except Exception as error:
        return error_response(f"Failed to delete product: {error}", 500)
    finally:
        if connection and connection.is_connected():
            connection.close()


if __name__ == "__main__":
    print("Starting Python Flask Server For Grocery Store Management System")
    app.run(port=5000)
