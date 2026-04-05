import { Button as ShadcnButton } from "@/components/ui/button"
import { cn } from "@/lib/utils"

function Button({ className, ...props }) {
  return <ShadcnButton className={cn(className)} {...props} />
}

export default Button
