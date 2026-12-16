/** Τα σχέδια της εφαρμογής: το logo και το μαρούλι (ζωγραφιές από το design/). */
import lettuceUrl from '../assets/lettuce.webp'
import logoUrl from '../assets/logo-roka.webp'

/**
 * Το logo: η λέξη «Ρόκα» από φύλλα ρόκας (ζωγραφιά, διάφανο φόντο).
 * Το πρωτότυπο είναι στο design/ (δες design/README.md και scripts/logo-transparent.py).
 */
export function RokaWordmark({ height, className }: { height: number; className?: string }) {
  return (
    <img
      src={logoUrl}
      alt="Ρόκα της ΘΟΠ"
      draggable={false}
      className={className}
      style={{ height, width: 'auto' }}
    />
  )
}

/** Μαρούλι: ζωγραφιά (design/lettuce-original.png), για το κουμπί «Τα μαρούλια του Λευτέρη». */
export function LettuceArt({ size = 28 }: { size?: number }) {
  return <img src={lettuceUrl} alt="" aria-hidden="true" draggable={false} width={size} height={size} />
}
