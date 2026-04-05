// Shared Framer Motion animation variants

export const fadeUpVariant = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
}

export const containerStagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.07,
    },
  },
}

export const cardItemVariant = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.28, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -8,
    transition: { duration: 0.2, ease: "easeIn" },
  },
}

export const slideInVariant = {
  hidden: { opacity: 0, x: -16, height: 0 },
  visible: {
    opacity: 1,
    x: 0,
    height: "auto",
    transition: { duration: 0.25, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    x: 16,
    height: 0,
    transition: { duration: 0.2, ease: "easeIn" },
  },
}

export const successVariant = {
  hidden: { opacity: 0, scale: 0.88 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { type: "spring", stiffness: 380, damping: 24 },
  },
  exit: {
    opacity: 0,
    scale: 0.88,
    transition: { duration: 0.18 },
  },
}

export const alertVariant = {
  hidden: { opacity: 0, y: -8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: { duration: 0.18 },
  },
}

export const summaryCardVariant = {
  hidden: { opacity: 0, y: 14 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.35, ease: "easeOut" },
  }),
}

// Cart item — slides in from the right, exits to the left
export const cartItemVariant = {
  hidden: { opacity: 0, x: 24, scale: 0.96 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 320, damping: 26 },
  },
  exit: {
    opacity: 0,
    x: -24,
    scale: 0.92,
    transition: { duration: 0.22, ease: "easeIn" },
  },
}

// Quantity number — bounces when value changes
export const quantityBounce = {
  initial: { scale: 1 },
  animate: { scale: [1, 1.35, 1], transition: { duration: 0.25, ease: "easeOut" } },
}

// Panel / form panel slide-down expand
export const expandVariant = {
  hidden: { opacity: 0, y: -8, scaleY: 0.96 },
  visible: {
    opacity: 1,
    y: 0,
    scaleY: 1,
    transition: { duration: 0.25, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -8,
    scaleY: 0.96,
    transition: { duration: 0.18, ease: "easeIn" },
  },
}

// Order card stagger entry
export const orderItemVariant = {
  hidden: { opacity: 0, y: 12 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.05, duration: 0.28, ease: "easeOut" },
  }),
}

// Toast / snackbar
export const toastVariant = {
  hidden: { opacity: 0, y: 32, scale: 0.92 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { type: "spring", stiffness: 420, damping: 30 },
  },
  exit: {
    opacity: 0,
    y: 24,
    scale: 0.92,
    transition: { duration: 0.22 },
  },
}

// Modal backdrop
export const backdropVariant = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.18 } },
  exit: { opacity: 0, transition: { duration: 0.15 } },
}

// Modal panel
export const modalVariant = {
  hidden: { opacity: 0, scale: 0.9, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { type: "spring", stiffness: 380, damping: 28 },
  },
  exit: {
    opacity: 0,
    scale: 0.92,
    y: 12,
    transition: { duration: 0.2 },
  },
}
