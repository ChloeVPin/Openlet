import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['small', 'large', 'title', 'phrase', 'word'],
      radius: ['control', 'panel', 'card'],
    },
  },
})

/** Joins class names. A later one wins over an earlier one it contradicts. */
export const cn = (...classes: ClassValue[]) => merge(clsx(classes))
