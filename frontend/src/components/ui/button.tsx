import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { Slot } from '@radix-ui/react-slot'
import { cn } from '@/lib/utils'
import type { ButtonHTMLAttributes } from 'react'
import { forwardRef } from 'react'

const buttonVariants = cva(
  'inline-flex items-center justify-center rounded-xl font-semibold transition-all duration-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none select-none',
  {
    variants: {
      variant: {
        default:
          'bg-gradient-to-r from-primary to-primary-dim text-background shadow-[0_4px_24px_rgba(0,230,118,0.25)] hover:shadow-[0_6px_32px_rgba(0,230,118,0.4)] hover:brightness-110 active:scale-[0.98]',
        danger:
          'bg-gradient-to-r from-danger to-danger-dim text-white shadow-[0_4px_24px_rgba(255,23,68,0.25)] hover:shadow-[0_6px_32px_rgba(255,23,68,0.4)] hover:brightness-110 active:scale-[0.98]',
        warning:
          'bg-gradient-to-r from-warning to-warning-dim text-background shadow-[0_4px_24px_rgba(255,145,0,0.25)] hover:shadow-[0_6px_32px_rgba(255,145,0,0.4)] hover:brightness-110 active:scale-[0.98]',
        ghost:
          'text-text-muted hover:text-text hover:bg-white/5 active:scale-[0.98]',
        outline:
          'border border-border-bright text-text hover:bg-white/5 hover:border-primary/40 active:scale-[0.98]',
        subtle:
          'bg-white/5 text-text hover:bg-white/10 border border-white/5 active:scale-[0.98]',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs gap-1',
        sm: 'h-8 px-3 text-sm gap-1.5',
        default: 'h-10 px-4 text-sm gap-2',
        lg: 'h-12 px-6 text-base gap-2',
        xl: 'h-14 px-8 text-lg gap-3',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
)

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export { Button, buttonVariants }
export type { ButtonProps }
