import { Store } from "lucide-react"

function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-lg">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between py-2 px-4 md:px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border bg-card p-2 text-foreground shadow-sm">
            <Store className="size-4" />
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Grocery POS
            </p>
            <h1 className="text-base font-semibold md:text-lg leading-tight">Dashboard</h1>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
