import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Package, Plus, Search, ShoppingCart, Trash, X } from "lucide-react"

import Button from "@/components/Button"
import ConfirmModal from "@/components/ConfirmModal"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  alertVariant,
  cardItemVariant,
  containerStagger,
  expandVariant,
  successVariant,
} from "@/lib/animations"
import { deleteProduct, getProducts, insertProduct } from "@/services/api"

const initialProductForm = {
  product_name: "",
  price_per_unit: "",
  stock_quantity: "",
  unit_id: "1",
}
const LOW_STOCK_THRESHOLD = 5

function formatPrice(price) {
  return `INR ${Number(price).toFixed(2)}`
}

// ── Skeleton card shown while loading ────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="rounded-2xl border bg-card p-5 space-y-4 animate-pulse">
      <div className="h-4 w-2/3 rounded bg-muted" />
      <div className="h-3 w-1/3 rounded bg-muted" />
      <div className="h-6 w-1/2 rounded bg-muted" />
      <div className="h-3 w-1/4 rounded bg-muted" />
      <div className="h-9 w-full rounded bg-muted mt-2" />
    </div>
  )
}

function Products({ onAddToCart, onProductDeleted, refreshTrigger = 0, onToast }) {
  const [products, setProducts] = useState([])
  const [productForm, setProductForm] = useState(initialProductForm)
  const [isAddProductOpen, setIsAddProductOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [deletingProductId, setDeletingProductId] = useState(null)
  const [pendingDeleteId, setPendingDeleteId] = useState(null) // for confirm modal
  const [error, setError] = useState("")
  const [adminError, setAdminError] = useState("")
  const [adminSuccess, setAdminSuccess] = useState("")
  const [searchQuery, setSearchQuery] = useState("")

  const firstInputRef = useRef(null)

  const loadProducts = useCallback(async () => {
    try {
      setIsLoading(true)
      const data = await getProducts()
      setProducts(Array.isArray(data) ? data : [])
      setError("")
    } catch (fetchError) {
      setError(fetchError.message || "Failed to load products.")
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadProducts()
  }, [loadProducts, refreshTrigger])

  // Auto-dismiss admin messages after 4 s
  useEffect(() => {
    if (!adminSuccess) return
    const t = setTimeout(() => setAdminSuccess(""), 4000)
    return () => clearTimeout(t)
  }, [adminSuccess])

  useEffect(() => {
    if (!adminError) return
    const t = setTimeout(() => setAdminError(""), 5000)
    return () => clearTimeout(t)
  }, [adminError])

  // Focus first input when form opens
  useEffect(() => {
    if (isAddProductOpen) {
      setTimeout(() => firstInputRef.current?.focus(), 80)
    }
  }, [isAddProductOpen])

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setProductForm((current) => ({ ...current, [name]: value }))
  }

  const handleAddProduct = async (event) => {
    event.preventDefault()

    setAdminError("")
    setAdminSuccess("")

    const productName = productForm.product_name.trim()
    const pricePerUnit = Number(productForm.price_per_unit)
    const stockQuantity = Number(productForm.stock_quantity)
    const unitId = Number(productForm.unit_id)

    if (!productName) { setAdminError("Product name is required."); return }
    if (Number.isNaN(pricePerUnit) || pricePerUnit <= 0) { setAdminError("Price per unit must be a valid number greater than 0."); return }
    if (Number.isNaN(stockQuantity) || stockQuantity < 0) { setAdminError("Stock quantity must be a valid number (0 or more)."); return }
    if (Number.isNaN(unitId) || unitId <= 0) { setAdminError("Unit ID must be a valid number greater than 0."); return }

    try {
      setIsAddingProduct(true)
      await insertProduct({
        product_name: productName,
        price_per_unit: pricePerUnit,
        stock_quantity: stockQuantity,
        unit_id: unitId,
      })
      setAdminSuccess("Product added successfully.")
      onToast?.("Product added successfully.", "success")
      setProductForm(initialProductForm)
      setIsAddProductOpen(false)
      await loadProducts()
    } catch (insertError) {
      const msg = insertError.message || "Failed to add product."
      setAdminError(msg)
      onToast?.(msg, "error")
    } finally {
      setIsAddingProduct(false)
    }
  }

  // Open confirm modal instead of directly deleting
  const requestDelete = (productId) => {
    setPendingDeleteId(productId)
  }

  const handleDeleteConfirmed = async () => {
    if (!pendingDeleteId) return
    const productId = pendingDeleteId

    setAdminError("")
    setAdminSuccess("")

    try {
      setDeletingProductId(productId)
      await deleteProduct(productId)
      setAdminSuccess("Product deleted successfully.")
      onToast?.("Product deleted.", "success")
      onProductDeleted?.(productId)
      await loadProducts()
    } catch (deleteError) {
      const msg = deleteError.message || "Failed to delete product."
      setAdminError(msg)
      onToast?.(msg, "error")
    } finally {
      setDeletingProductId(null)
      setPendingDeleteId(null)
    }
  }

  const pendingDeleteProduct = useMemo(
    () => products.find((p) => p.product_id === pendingDeleteId),
    [products, pendingDeleteId]
  )

  // Client-side search filter
  const filteredProducts = useMemo(() => {
    if (!searchQuery.trim()) return products
    const q = searchQuery.toLowerCase()
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.unit_name?.toLowerCase().includes(q)
    )
  }, [products, searchQuery])

  return (
    <section className="space-y-3">
      {/* ── Header row ── */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold md:text-2xl">Products</h2>
          <p className="text-sm text-muted-foreground">Inventory and billing.</p>
        </div>

        <Button
          onClick={() => setIsAddProductOpen((c) => !c)}
          type="button"
          variant="outline"
          className="gap-1.5 transition-all duration-200"
        >
          <motion.span
            animate={{ rotate: isAddProductOpen ? 45 : 0 }}
            transition={{ duration: 0.2 }}
            className="inline-flex"
          >
            <Plus className="size-4" />
          </motion.span>
          {isAddProductOpen ? "Close" : "Add Product"}
        </Button>
      </div>

      {/* ── Add-product form ── */}
      <AnimatePresence>
        {isAddProductOpen && (
          <motion.div
            key="add-form"
            variants={expandVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            style={{ originY: 0 }}
          >
            <Card>
              <CardHeader className="space-y-0">
                <CardTitle className="text-lg">Add Product</CardTitle>
                <CardDescription>Create a new inventory item.</CardDescription>
              </CardHeader>
              <CardContent>
                <form className="grid gap-3 md:grid-cols-2" onSubmit={handleAddProduct}>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="product_name">
                      Product Name
                    </label>
                    <Input
                      id="product_name"
                      name="product_name"
                      placeholder="e.g. Brown Bread"
                      value={productForm.product_name}
                      onChange={handleFormChange}
                      ref={firstInputRef}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="price_per_unit">
                      Unit Price
                    </label>
                    <Input
                      id="price_per_unit"
                      min="0"
                      name="price_per_unit"
                      placeholder="e.g. 55"
                      step="0.01"
                      type="number"
                      value={productForm.price_per_unit}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="stock_quantity">
                      Stock
                    </label>
                    <Input
                      id="stock_quantity"
                      min="0"
                      name="stock_quantity"
                      placeholder="e.g. 20"
                      step="1"
                      type="number"
                      value={productForm.stock_quantity}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground" htmlFor="unit_id">
                      Unit ID
                    </label>
                    <Input
                      id="unit_id"
                      min="1"
                      name="unit_id"
                      step="1"
                      type="number"
                      value={productForm.unit_id}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="md:col-span-2 flex flex-wrap gap-2">
                    <Button className="flex-1 md:flex-none md:w-auto" disabled={isAddingProduct} type="submit">
                      <Plus className="size-4" />
                      {isAddingProduct ? "Adding…" : "Add Product"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1 md:flex-none md:w-auto"
                      onClick={() => { setProductForm(initialProductForm); setAdminError("") }}
                    >
                      Reset
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Inline form feedback (auto-dismiss) ── */}
      <AnimatePresence>
        {adminSuccess && (
          <motion.div
            key="admin-success"
            variants={successVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3 text-sm text-emerald-700 flex items-center gap-2"
          >
            <span className="flex-1">{adminSuccess}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {adminError && (
          <motion.div
            key="admin-error"
            variants={alertVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive flex items-center justify-between gap-2"
          >
            <span className="flex-1">{adminError}</span>
            <button
              onClick={() => setAdminError("")}
              className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
              aria-label="Dismiss"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Search bar (only show when data is loaded) ── */}
      {!isLoading && !error && products.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            id="product-search"
            placeholder="Search products…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            aria-label="Search products"
          />
          {searchQuery && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      )}

      {/* ── Loading skeletons ── */}
      {isLoading && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* ── Fetch error ── */}
      {!isLoading && error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive text-center space-y-3">
          <p>{error}</p>
          <Button variant="outline" size="sm" onClick={loadProducts}>
            Retry
          </Button>
        </div>
      )}

      {/* ── Empty state ── */}
      {!isLoading && !error && filteredProducts.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground space-y-2">
          <Package className="size-8 mx-auto opacity-30" />
          {searchQuery ? (
            <p>No products match &ldquo;<strong>{searchQuery}</strong>&rdquo;.</p>
          ) : (
            <p>No products yet. Add your first product above.</p>
          )}
        </div>
      )}

      {/* ── Product grid ── */}
      {!isLoading && !error && filteredProducts.length > 0 && (
        <motion.div
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          variants={containerStagger}
          initial="hidden"
          animate="visible"
        >
          <AnimatePresence>
            {filteredProducts.map((product) => {
              const stockQuantity = Number(product.stock_quantity ?? 0)
              const isOutOfStock = stockQuantity <= 0
              const isLowStock = stockQuantity > 0 && stockQuantity < LOW_STOCK_THRESHOLD
              const isDeleting = deletingProductId === product.product_id

              return (
                <motion.div
                  key={product.product_id}
                  layout
                  variants={cardItemVariant}
                  exit="exit"
                  whileHover={!isOutOfStock ? { y: -3, transition: { duration: 0.18 } } : {}}
                  className="group"
                >
                  <Card className="h-full flex flex-col justify-between transition-shadow duration-200 group-hover:shadow-md">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="line-clamp-1 text-base">{product.name}</CardTitle>
                        {isLowStock && (
                          <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                            Low
                          </span>
                        )}
                        {isOutOfStock && (
                          <span className="shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-600 dark:bg-red-950/40 dark:text-red-400">
                            Out
                          </span>
                        )}
                      </div>
                      <CardDescription className="flex items-center gap-1.5 text-xs uppercase">
                        <Package className="size-3.5" />
                        {product.unit_name || `Unit #${product.unit_id}`}
                      </CardDescription>
                    </CardHeader>

                    <CardContent className="space-y-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Price per unit</p>
                        <p className="text-lg font-semibold tabular-nums">{formatPrice(product.price_per_unit)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">Stock</p>
                        <p className={`text-sm font-medium tabular-nums ${isOutOfStock ? "text-destructive" : isLowStock ? "text-amber-600" : "text-foreground"}`}>
                          {stockQuantity} units
                        </p>
                      </div>
                    </CardContent>

                    <CardFooter className="gap-2">
                      <Button
                        className="flex-1"
                        disabled={isOutOfStock || isDeleting}
                        onClick={() => onAddToCart({ ...product, stock_quantity: stockQuantity })}
                      >
                        <ShoppingCart className="size-4" />
                        {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                      </Button>

                      <Button
                        aria-label={isDeleting ? "Deleting product" : "Delete product"}
                        className="shrink-0"
                        disabled={isDeleting}
                        onClick={() => requestDelete(product.product_id)}
                        size="icon"
                        title="Delete product"
                        variant="destructive"
                      >
                        {isDeleting ? (
                          <span className="size-4 rounded-full border-2 border-background/40 border-t-background animate-spin" />
                        ) : (
                          <Trash className="size-4" />
                        )}
                      </Button>
                    </CardFooter>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* ── Delete confirmation modal ── */}
      <ConfirmModal
        open={!!pendingDeleteId}
        title="Delete product?"
        description={
          pendingDeleteProduct
            ? `"${pendingDeleteProduct.name}" will be permanently removed from inventory. This cannot be undone.`
            : "This product will be permanently removed from inventory."
        }
        confirmLabel="Delete"
        isConfirming={!!deletingProductId}
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setPendingDeleteId(null)}
      />
    </section>
  )
}

export default Products
