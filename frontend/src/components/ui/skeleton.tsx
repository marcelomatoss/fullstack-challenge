import { cn } from '@/lib/utils'
import type { HTMLAttributes } from 'react'

function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-card-hover', className)}
      {...props}
    />
  )
}

export { Skeleton }
