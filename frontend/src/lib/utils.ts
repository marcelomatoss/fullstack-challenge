import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(cents: number | bigint): string {
  const value = Number(cents) / 100
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatMultiplier(multiplier: number): string {
  return `${multiplier.toFixed(2)}x`
}

export function getMultiplierColor(multiplier: number): string {
  if (multiplier < 2) return 'text-danger'
  if (multiplier < 10) return 'text-warning'
  return 'text-primary'
}
