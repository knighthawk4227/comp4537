import type { ClassValue } from 'clsx'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function validateEmail(email: string): string {
  if (!email.trim()) {
    return 'Email is required.'
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address.'
  }

  return ''
}

export function validatePassword(password: string): string {
  if (!password) {
    return 'Password is required.'
  }

  if (password.length < 8) {
    return 'Password must be at least 8 characters.'
  }

  return ''
}

export function validateName(name: string): string {
  if (!name.trim()) {
    return 'Name is required.'
  }

  if (name.trim().length < 2) {
    return 'Name must be at least 2 characters.'
  }

  return ''
}

export function formatDate(date?: string) {
  if (!date) return 'No date'

  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })
}
