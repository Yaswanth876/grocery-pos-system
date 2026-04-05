import { AnimatePresence, motion } from "framer-motion"
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react"
import { useEffect } from "react"

import { toastVariant } from "@/lib/animations"

const ICON_MAP = {
  success: <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />,
  error: <AlertCircle className="size-4 shrink-0 text-destructive" />,
  info: <Info className="size-4 shrink-0 text-primary" />,
}

const BG_MAP = {
  success: "border-emerald-500/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300",
  error: "border-destructive/30 bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300",
  info: "border-primary/20 bg-primary/5 text-foreground",
}

/**
 * @param {{ toasts: Array<{id:string, message:string, type:'success'|'error'|'info'}>, onDismiss: (id:string)=>void }} props
 */
function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 items-end"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </AnimatePresence>
    </div>
  )
}

function ToastItem({ toast, onDismiss }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 3500)
    return () => clearTimeout(timer)
  }, [toast.id, onDismiss])

  return (
    <motion.div
      layout
      variants={toastVariant}
      initial="hidden"
      animate="visible"
      exit="exit"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm max-w-xs w-full ${BG_MAP[toast.type] ?? BG_MAP.info}`}
    >
      {ICON_MAP[toast.type]}
      <span className="flex-1 leading-snug">{toast.message}</span>
      <button
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss"
      >
        <X className="size-3.5" />
      </button>
    </motion.div>
  )
}

export default ToastContainer
