import { AnimatePresence, motion } from "framer-motion"
import { Minus, Plus, ShoppingBag, ShoppingCart, Trash2 } from "lucide-react"
import { useEffect, useRef } from "react"

import Button from "@/components/Button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { alertVariant, cartItemVariant, successVariant } from "@/lib/animations"

function formatPrice(price) {
  return `INR ${Number(price).toFixed(2)}`
}

/**
 * Animated quantity badge — bounces when the number changes.
 */
function AnimatedQty({ value }) {
  const prevRef = useRef(value)
  const changed = prevRef.current !== value
  useEffect(() => { prevRef.current = value })

  return (
    <motion.span
      key={value}
      initial={changed ? { scale: 1.45, color: "var(--color-primary)" } : false}
      animate={{ scale: 1, color: "inherit" }}
      transition={{ type: "spring", stiffness: 420, damping: 20 }}
      className="min-w-8 px-2 text-center text-sm font-semibold tabular-nums inline-block"
    >
      {value}
    </motion.span>
  )
}

function Cart({
  cartItems,
  customerName,
  onCustomerNameChange,
  onIncrement,
  onDecrement,
  onRemove,
  onCheckout,
  isPlacingOrder,
  orderError,
  orderSuccess,
  cartTotal,
}) {
  const isEmpty = cartItems.length === 0

  return (
    <aside>
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingBag className="size-5 text-primary" />
            Cart
            <AnimatePresence>
              {!isEmpty && (
                <motion.span
                  key="badge"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 420, damping: 22 }}
                  className="ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[11px] font-semibold text-background"
                >
                  {cartItems.reduce((s, i) => s + i.quantity, 0)}
                </motion.span>
              )}
            </AnimatePresence>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Customer name input */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium" htmlFor="customer-name">
              Customer
            </label>
            <Input
              id="customer-name"
              placeholder="Enter customer name"
              value={customerName}
              onChange={(event) => onCustomerNameChange(event.target.value)}
              autoComplete="off"
            />
          </div>

          {/* Cart items list */}
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {isEmpty ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground"
                >
                  <ShoppingCart className="size-8 opacity-25" />
                  <p>Cart is empty</p>
                  <p className="text-xs">Add products from the inventory.</p>
                </motion.div>
              ) : (
                cartItems.map((item) => (
                  <motion.div
                    key={item.product_id}
                    layout
                    variants={cartItemVariant}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    className="space-y-2.5 rounded-xl border bg-secondary/20 p-3 transition-shadow hover:shadow-sm"
                  >
                    {/* Item header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-sm leading-snug">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.unit_name || `Unit #${item.unit_id}`}
                          &nbsp;·&nbsp;
                          <span className="tabular-nums">{formatPrice(item.price_per_unit)}</span> each
                        </p>
                      </div>
                      <button
                        className="shrink-0 rounded-md p-1 text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => onRemove(item.product_id)}
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        title="Remove item"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>

                    {/* Qty stepper + line total */}
                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border bg-background">
                        <button
                          className="rounded-l-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
                          onClick={() => onDecrement(item.product_id)}
                          type="button"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3.5" />
                        </button>

                        <AnimatedQty value={item.quantity} />

                        <button
                          className="rounded-r-lg p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
                          onClick={() => onIncrement(item.product_id)}
                          type="button"
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      <p className="text-sm font-semibold tabular-nums">
                        {formatPrice(item.quantity * Number(item.price_per_unit))}
                      </p>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          {/* Error / success banners */}
          <AnimatePresence>
            {orderError && (
              <motion.div
                key="order-error"
                variants={alertVariant}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {orderError}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {orderSuccess && (
              <motion.div
                key="order-success"
                variants={successVariant}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="rounded-xl border border-emerald-500/30 bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
              >
                {orderSuccess}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>

        <CardFooter className="flex-col items-stretch gap-3 border-t bg-secondary/10 pt-4">
          {/* Animated grand total */}
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-medium">Grand Total</span>
            <motion.span
              key={cartTotal.toFixed(0)}
              initial={{ scale: 1.1, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 22 }}
              className="text-xl font-bold tabular-nums"
            >
              {formatPrice(cartTotal)}
            </motion.span>
          </div>

          <Button
            className="w-full transition-all duration-200"
            disabled={isPlacingOrder || isEmpty}
            onClick={onCheckout}
          >
            {isPlacingOrder ? (
              <span className="flex items-center gap-2">
                <span className="size-4 rounded-full border-2 border-background/40 border-t-background animate-spin" />
                Placing order…
              </span>
            ) : (
              "Checkout"
            )}
          </Button>
        </CardFooter>
      </Card>
    </aside>
  )
}

export default Cart
