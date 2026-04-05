import axios from "axios"

const DEFAULT_BASE_URL = "/api"
const BASE_URL = import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

function unwrapResponse(response) {
  const payload = response?.data

  if (!payload) {
    throw new Error("Empty response from server.")
  }

  if (payload.status !== "success") {
    const message = payload.error || payload.message || "Request failed."
    throw new Error(message)
  }

  return payload.data
}

function getErrorMessage(error, fallbackMessage) {
  if (!error?.response && error?.message === "Network Error") {
    return "Network error: unable to reach backend API. Ensure Flask server is running on port 5000."
  }

  return (
    error?.response?.data?.error ||
    error?.response?.data?.message ||
    error?.message ||
    fallbackMessage
  )
}

export async function getProducts() {
  try {
    const response = await apiClient.get("/getProducts")
    return unwrapResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, "Unable to fetch products right now."))
  }
}

export async function insertOrder(orderPayload) {
  try {
    const response = await apiClient.post("/insertOrder", orderPayload)
    return unwrapResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, "Unable to place the order right now."))
  }
}

export async function getAllOrders() {
  try {
    const response = await apiClient.get("/getAllOrders")
    return unwrapResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, "Unable to fetch order details right now."))
  }
}

export async function insertProduct(product) {
  try {
    const response = await apiClient.post("/insertProduct", product)
    return unwrapResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, "Unable to add product right now."))
  }
}

export async function deleteProduct(product_id) {
  try {
    const response = await apiClient.post("/deleteProduct", { product_id })
    return unwrapResponse(response)
  } catch (error) {
    throw new Error(getErrorMessage(error, "Unable to delete product right now."))
  }
}

export { BASE_URL }
