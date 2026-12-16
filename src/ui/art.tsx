/** Χρωματιστά σχέδια της εφαρμογής: το φύλλο ρόκας (logo) και το μαρούλι. */
import type { SVGProps } from 'react'

type ArtProps = SVGProps<SVGSVGElement> & { size?: number }

/** Φύλλο ρόκας: λοβοί δεξιά-αριστερά και ένας μεγάλος στην κορυφή. */
export function RokaLogo({ size = 32, ...rest }: ArtProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" {...rest}>
      <g transform="rotate(28 32 32)">
        <g fill="#3E8E3A">
          <ellipse cx="32" cy="15" rx="11" ry="12" />
          <ellipse cx="22" cy="31" rx="8" ry="5.5" transform="rotate(-28 22 31)" />
          <ellipse cx="42" cy="31" rx="8" ry="5.5" transform="rotate(28 42 31)" />
          <ellipse cx="25" cy="42" rx="5.5" ry="4" transform="rotate(-28 25 42)" />
          <ellipse cx="39" cy="42" rx="5.5" ry="4" transform="rotate(28 39 42)" />
          <ellipse cx="28" cy="50" rx="3.5" ry="2.8" transform="rotate(-28 28 50)" />
          <ellipse cx="36" cy="50" rx="3.5" ry="2.8" transform="rotate(28 36 50)" />
          <rect x="29" y="14" width="6" height="40" rx="3" />
        </g>
        <g fill="none" stroke="#CFE8C4" strokeWidth="1.8" strokeLinecap="round">
          <path d="M32 61V12" />
          <path d="M32 31l-9-3M32 31l9-3M32 42l-6-2M32 42l6-2M32 20l-5-4M32 20l5-4" />
        </g>
        <path d="M32 54v8" stroke="#2F6E2C" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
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
