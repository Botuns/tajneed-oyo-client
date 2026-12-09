import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

// Teach tailwind-merge the custom button shadows (tailwind.config.ts) so they
// conflict with shadow-none / shadow-sm instead of being read as shadow colours.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [
        {
          shadow: [
            "btn-primary",
            "btn-primary-pressed",
            "btn-secondary",
            "btn-secondary-pressed",
          ],
        },
      ],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
