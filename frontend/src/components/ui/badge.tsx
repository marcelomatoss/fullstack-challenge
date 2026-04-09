import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import type { HTMLAttributes } from 'react'

const badgeVariants = cva(
  'inline-flex items-center rounded-lg px-2 py-0.5 text-xs font-mono font-semibold transition-all',
  {
    variants: {
      variant: {
        default: 'bg-primary/15 text-primary border border-primary/20',
        danger: 'bg-danger/15 text-danger border border-danger/20',
        warning: 'bg-warning/15 text-warning border border-warning/20',
        muted: 'bg-white/5 text-text-muted border border-white/5',
        gold: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/20',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
