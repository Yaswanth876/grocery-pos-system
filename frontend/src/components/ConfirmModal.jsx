import { AnimatePresence, motion } from "framer-motion"

import { backdropVariant, modalVariant } from "@/lib/animations"

/**
 * Accessible confirmation dialog
 * @param {{ open: boolean, title: string, description: string, confirmLabel?: string, isConfirming?: boolean, onConfirm: ()=>void, onCancel: ()=>void }} props
 */
function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  isConfirming = false,
  onConfirm,
  onCancel,
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            variants={backdropVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
            onClick={onCancel}
          />

          {/* Panel */}
          <motion.div
            key="panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            variants={modalVariant}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed left-1/2 top-1/2 z-50 w-full max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-card p-6 shadow-2xl"
          >
            <h2
              id="confirm-modal-title"
              className="text-base font-semibold"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
                {description}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={isConfirming}
                onClick={onCancel}
                className="rounded-lg border px-4 py-2 text-sm font-medium transition hover:bg-accent disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isConfirming}
                onClick={onConfirm}
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background transition hover:opacity-80 disabled:opacity-50"
              >
                {isConfirming ? "Deleting…" : confirmLabel}
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

export default ConfirmModal
