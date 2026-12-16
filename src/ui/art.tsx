/** Το logo και τα χρωματιστά σχέδια της εφαρμογής (μαρούλι). */
import clsx from 'clsx'
import type { SVGProps } from 'react'
import logoUrl from '../assets/logo-roka.webp'

type ArtProps = SVGProps<SVGSVGElement> & { size?: number }

/**
 * Το logo: η λέξη «Ρόκα» από φύλλα ρόκας (ζωγραφιά, διάφανο φόντο), και δίπλα μικρά «της ΘΟΠ».
 * Το πρωτότυπο είναι στο design/. Η εικόνα της εφαρμογής βγαίνει από εκεί (δες design/README.md και scripts/logo-transparent.py).
 */
export function RokaWordmark({ height, className }: { height: number; className?: string }) {
  return (
    <span className={clsx('inline-flex items-end gap-1', className)}>
      <img src={logoUrl} alt="Ρόκα" draggable={false} style={{ height, width: 'auto' }} />
      <span
        className="font-extrabold whitespace-nowrap text-leaf-ink"
        style={{ fontSize: Math.max(11, Math.round(height * 0.3)), paddingBottom: height * 0.12 }}
      >
        της ΘΟΠ
      </span>
    </span>
  )
}

/** Μαρούλι: κεφάλι με κυματιστά φύλλα σε τρεις αποχρώσεις πράσινου. */
export function LettuceArt({ size = 28, ...rest }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" {...rest}>
      {/* πίσω φύλλα */}
      <g fill="#6DB33F">
        <circle cx="14" cy="30" r="10" />
        <circle cx="50" cy="30" r="10" />
        <circle cx="22" cy="17" r="10" />
        <circle cx="42" cy="17" r="10" />
        <circle cx="32" cy="12" r="9" />
      </g>
      {/* μεσαία φύλλα */}
      <g fill="#8BC34A">
        <circle cx="20" cy="38" r="11" />
        <circle cx="44" cy="38" r="11" />
        <circle cx="32" cy="25" r="11" />
      </g>
      {/* μπροστινό φύλλο */}
      <path d="M12 42c0-11 9-17 20-17s20 6 20 17c0 10-9 16-20 16s-20-6-20-16z" fill="#B5DB7A" />
      <path
        d="M12 42c3 3 6 3 8 0 2 3 5 3 7 0 2 3 6 3 8 0 2 3 5 3 7 0 2 3 6 3 10 0"
        fill="none"
        stroke="#6DB33F"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g fill="none" stroke="#5A9A32" strokeWidth="1.8" strokeLinecap="round">
        <path d="M32 56V31" />
        <path d="M32 46l-8-5M32 46l8-5M32 38l-6-4M32 38l6-4" />
      </g>
    </svg>
  )
}
