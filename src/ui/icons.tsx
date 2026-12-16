/** Εικονίδια γραμμής (stroke) σε ένα σημείο. Χρώμα από το currentColor. */
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Svg({ size = 22, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const ArrowLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
)
export const CheckIcon = (p: IconProps) => (
  <Svg strokeWidth={2.4} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)
export const ChevronLeftIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M15 6l-6 6 6 6" />
  </Svg>
)
export const ChevronRightIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
)
export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)
export const InfoIcon = (p: IconProps) => (
  <Svg size={16} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Svg>
)
export const CommentPlusIcon = (p: IconProps) => (
  <Svg size={16} strokeWidth={2} {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M12 8v5M9.5 10.5h5" />
  </Svg>
)
export const FlagIcon = (p: IconProps) => (
  <Svg size={14} {...p}>
    <path d="M5 21V4h12l-2.5 4L17 12H5" />
  </Svg>
)
export const MinutesIcon = (p: IconProps) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M10 12h5M10 16h5" />
  </Svg>
)
export const BroomIcon = (p: IconProps) => (
  <Svg size={20} strokeWidth={2} {...p}>
    <path d="M15 3l-4 9" />
    <path d="M6.5 12h9l2 9h-13z" />
    <path d="M9 16v5M13 16v5" />
  </Svg>
)
export const UploadIcon = (p: IconProps) => (
  <Svg size={20} {...p}>
    <path d="M12 16V4M7 9l5-5 5 5" />
    <path d="M4 16v4h16v-4" />
  </Svg>
)
export const PlusIcon = (p: IconProps) => (
  <Svg size={18} strokeWidth={2.6} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
export const PhoneIcon = (p: IconProps) => (
  <Svg size={16} {...p}>
    <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
  </Svg>
)
export const TrashIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </Svg>
)
export const ZoomInIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3M11 8v6M8 11h6" />
  </Svg>
)
export const ZoomOutIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3M8 11h6" />
  </Svg>
)
