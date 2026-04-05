import { useCallback, useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ClipboardList, Receipt } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getAllOrders } from "@/services/api"
import { orderItemVariant } from "@/lib/animations"

function formatPrice(price) {
  return `INR ${Number(price).toFixed(2)}`
}

function formatDateTime(value) {
  if (!value) return "N/A"

  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return String(value)

  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(parsed)
}

// Skeleton for a single order row
function OrderSkeleton() {
  return (
    <div className="rounded-xl border bg-secondary/10 p-3 space-y-2 animate-pulse">
      <div className="flex justify-between">
        <div className="h-3.5 w-1/4 rounded bg-muted" />
        <div className="h-3 w-1/3 rounded bg-muted" />
      </div>
      <div className="flex justify-between">
        <div className="h-3 w-2/5 rounded bg-muted" />
        <div className="h-3.5 w-1/5 rounded bg-muted" />
      </div>
      <div className="space-y-1.5 pt-1">
        <div className="h-3 w-full rounded bg-muted" />
        <div className="h-3 w-4/5 rounded bg-muted" />
      </div>
    </div>
  )
}

function OrderDetails({ refreshTrigger = 0 }) {
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState("")

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await getAllOrders()
      const normalized = Array.isArray(data) ? data : []
      normalized.sort((a, b) => Number(b.order_id) - Number(a.order_id))
      setOrders(normalized)
      setError("")
    } catch (fetchError) {
      setError(fetchError.message || "Failed to load order details.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadOrders()
  }, [loadOrders, refreshTrigger])

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ClipboardList className="size-5 text-primary" />
          Orders
          {!isLoading && orders.length > 0 && (
            <span className="ml-auto text-xs font-normal text-muted-foreground">
              {orders.length} record{orders.length !== 1 ? "s" : ""}
            </span>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Loading skeletons */}
        {isLoading && (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <OrderSkeleton key={i} />
            ))}
          </div>
        )}

        {/* Fetch error */}
        {!isLoading && error && (
          <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive text-center">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !error && orders.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
            <Receipt className="size-8 opacity-25" />
            <p>No orders yet.</p>
            <p className="text-xs">Orders will appear here after checkout.</p>
          </div>
        )}

        {/* Orders list */}
        {!isLoading && !error && orders.length > 0 && (
          <AnimatePresence initial={false}>
            {orders.map((order, i) => (
              <motion.div
                key={order.order_id}
                custom={i}
                variants={orderItemVariant}
                initial="hidden"
                animate="visible"
                className="space-y-2 rounded-xl border bg-secondary/20 p-3 transition-shadow hover:shadow-sm"
              >
                {/* Order header */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">Order #{order.order_id}</p>
                  <p className="text-xs text-muted-foreground">{formatDateTime(order.datetime)}</p>
                </div>

                {/* Customer + total */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <p>
                    <span className="text-muted-foreground">Customer:</span>{" "}
                    <span className="font-medium">{order.customer_name}</span>
                  </p>
                  <p className="font-semibold tabular-nums text-base">{formatPrice(order.total)}</p>
                </div>

                {/* Line items */}
                <div className="space-y-1 text-sm">
                  {(Array.isArray(order.order_details) ? order.order_details : []).map((item, index) => (
                    <div
                      key={`${order.order_id}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-dashed bg-background px-2.5 py-1.5"
                    >
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {item.product_name || "Deleted"}{" "}
                        <span className="font-semibold text-foreground">× {item.quantity}</span>
                      </p>
                      <p className="shrink-0 text-xs font-medium tabular-nums">
                        {formatPrice(item.total_price)}
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </CardContent>
    </Card>
  )
}

export default OrderDetails
