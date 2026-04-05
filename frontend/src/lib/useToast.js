import { useCallback, useState } from "react"

let _idCounter = 0

/**
 * Simple toast queue hook.
 * Returns { toasts, addToast, dismissToast }
 */
export function useToast() {
  const [toasts, setToasts] = useState([])

  const addToast = useCallback((message, type = "info") => {
    const id = `toast-${++_idCounter}`
    setToasts((prev) => [...prev, { id, message, type }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return { toasts, addToast, dismissToast }
}
