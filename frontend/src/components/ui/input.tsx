import { cn } from '@/lib/utils'
import { forwardRef } from 'react'
import type { InputHTMLAttributes } from 'react'

const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-11 w-full rounded-xl bg-black/30 border border-white/[0.08] px-4 py-2 text-sm text-text font-mono',
        'placeholder:text-text-dim',
        'focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50',
        'disabled:cursor-not-allowed disabled:opacity-40',
        'transition-all duration-200',
        className
      )}
      ref={ref}
      {...props}
    />
  )
)
Input.displayName = 'Input'

export { Input }
