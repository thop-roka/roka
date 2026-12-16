/** Τα σχέδια της εφαρμογής: το logo και το μαρούλι (ζωγραφιές από το design/). */
import clsx from 'clsx'
import lettuceUrl from '../assets/lettuce.webp'
import logoUrl from '../assets/logo-roka.webp'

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

/** Μαρούλι: ζωγραφιά (design/lettuce-original.png), για το κουμπί «Τα μαρούλια του Λευτέρη». */
export function LettuceArt({ size = 28 }: { size?: number }) {
  return <img src={lettuceUrl} alt="" aria-hidden="true" draggable={false} width={size} height={size} />
}
