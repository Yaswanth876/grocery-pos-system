import { useMemo, useState } from "react"
import { motion } from "framer-motion"

import Cart from "@/components/Cart"
import Navbar from "@/components/Navbar"
import OrderDetails from "@/components/OrderDetails"
import Products from "@/components/Products"
import Button from "@/components/Button"
import { insertOrder } from "@/services/api"
import { fadeUpVariant, summaryCardVariant } from "@/lib/animations"

function App() {
  const [cartItems, setCartItems] = useState([])
  const [customerName, setCustomerName] = useState("")
  const [isPlacingOrder, setIsPlacingOrder] = useState(false)
  const [orderError, setOrderError] = useState("")
  const [orderSuccess, setOrderSuccess] = useState("")
  const [inventoryRefreshKey, setInventoryRefreshKey] = useState(0)
  const [orderHistoryRefreshKey, setOrderHistoryRefreshKey] = useState(0)

  const cartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  )

  const cartTotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) => sum + item.quantity * Number(item.price_per_unit),
        0
      ),
    [cartItems]
  )

  const productCount = useMemo(() => cartItems.length, [cartItems])

  const addToCart = (product) => {
    setOrderError("")
    setOrderSuccess("")

    setCartItems((current) => {
      const availableStock = Number(product.stock_quantity ?? 0)
      if (availableStock <= 0) {
        setOrderError(`${product.name} is out of stock.`)
        return current
      }

      const currentItem = current.find((item) => item.product_id === product.product_id)
      if (currentItem) {
        if (currentItem.quantity >= availableStock) {
          setOrderError(`Only ${availableStock} units available for ${product.name}.`)
          return current
        }

        return current.map((item) =>
          item.product_id === product.product_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...current, { ...product, stock_quantity: availableStock, quantity: 1 }]
    })
  }

  const incrementItem = (productId) => {
    setOrderError("")
    setOrderSuccess("")
    setCartItems((current) => {
      const existing = current.find((item) => item.product_id === productId)
      if (!existing) {
        return current
      }

      const availableStock = Number(existing.stock_quantity ?? 0)
      if (existing.quantity >= availableStock) {
        setOrderError(`Only ${availableStock} units available for ${existing.name}.`)
        return current
      }

      return current.map((item) =>
        item.product_id === productId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    })
  }

  const decrementItem = (productId) => {
    setOrderError("")
    setOrderSuccess("")
    setCartItems((current) =>
      current
        .map((item) =>
          item.product_id === productId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    )
  }

  const removeItem = (productId) => {
    setOrderError("")
    setOrderSuccess("")
    setCartItems((current) => current.filter((item) => item.product_id !== productId))
  }

  const handleProductDeleted = (productId) => {
    setCartItems((current) => current.filter((item) => item.product_id !== productId))
  }

  const refreshDashboard = () => {
    setInventoryRefreshKey((current) => current + 1)
    setOrderHistoryRefreshKey((current) => current + 1)
  }

  const placeOrder = async () => {
    setOrderError("")
    setOrderSuccess("")

    const trimmedName = customerName.trim()
    if (!trimmedName) {
      setOrderError("Please enter a customer name before checkout.")
      return
    }

    if (cartItems.length === 0) {
      setOrderError("Your cart is empty. Add products before checkout.")
      return
    }

    const payload = {
      customer_name: trimmedName,
      grand_total: Number(cartTotal.toFixed(2)),
      order_details: cartItems.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        total_price: Number((item.quantity * Number(item.price_per_unit)).toFixed(2)),
      })),
    }

    try {
      setIsPlacingOrder(true)
      const data = await insertOrder(payload)
      const orderId = data?.order_id
      setOrderSuccess(
        orderId
          ? `Order placed successfully. Order ID: ${orderId}`
          : "Order placed successfully."
      )
      setCartItems([])
      setCustomerName("")
      setInventoryRefreshKey((current) => current + 1)
      setOrderHistoryRefreshKey((current) => current + 1)
    } catch (error) {
      setOrderError(error.message || "Failed to place order. Please try again.")
    } finally {
      setIsPlacingOrder(false)
    }
  }

  const summaryCards = [
    { label: "Lines", value: productCount },
    { label: "Items", value: cartCount },
    { label: "Total", value: `INR ${cartTotal.toFixed(0)}` },
  ]

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl space-y-4 p-4 md:p-6">
        {/* ── Header Section ── */}
        <section className="rounded-3xl border bg-card p-5 shadow-sm md:p-7">
          <div className="relative grid gap-5 md:grid-cols-[1.5fr_1fr] md:items-end">
            {/* Title fade-up */}
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUpVariant}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                Billing
              </p>
              <h2 className="mt-2 text-2xl font-semibold md:text-3xl">Stock and checkout</h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Manage products, cart, and orders.
              </p>
            </motion.div>

            {/* Staggered summary cards */}
            <div className="grid grid-cols-3 gap-2">
              {summaryCards.map((card, i) => (
                <motion.div
                  key={card.label}
                  className="rounded-2xl border bg-background p-3 text-center"
                  custom={i}
                  initial="hidden"
                  animate="visible"
                  variants={summaryCardVariant}
                  whileHover={{ scale: 1.06 }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                >
                  <p className="text-xs text-muted-foreground">{card.label}</p>
                  <p className="text-lg font-semibold">{card.value}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <Button onClick={refreshDashboard} type="button" variant="outline">
            Refresh
          </Button>
        </div>

        <section className="grid gap-6 md:grid-cols-[2fr_1fr]">
          <Products
            onAddToCart={addToCart}
            onProductDeleted={handleProductDeleted}
            refreshTrigger={inventoryRefreshKey}
          />

          <div className="space-y-6">
            <Cart
              cartItems={cartItems}
              customerName={customerName}
              onCustomerNameChange={setCustomerName}
              onIncrement={incrementItem}
              onDecrement={decrementItem}
              onRemove={removeItem}
              onCheckout={placeOrder}
              isPlacingOrder={isPlacingOrder}
              orderError={orderError}
              orderSuccess={orderSuccess}
              cartTotal={cartTotal}
            />

            <OrderDetails refreshTrigger={orderHistoryRefreshKey} />
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
