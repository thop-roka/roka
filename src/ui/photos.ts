/** Διαδρομή για αρχεία του public/ που δουλεύει και κάτω από υποφάκελο (GitHub Pages). */
export const publicUrl = (path: string) => `${import.meta.env.BASE_URL}${path}`
