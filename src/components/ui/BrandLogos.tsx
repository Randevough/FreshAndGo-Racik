export type PaymentBrand =
  | 'QRIS'
  | 'GoPay'
  | 'OVO'
  | 'DANA'
  | 'ShopeePay'
  | 'BCA'
  | 'Mandiri'
  | 'BNI'

export type CourierBrand = 'jne-reg' | 'jnt-exp' | 'sicepat-exp' | 'gosend-inst'

interface LogoProps {
  height?: number
  className?: string
}

export function QrisLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 76 24"
      fill="none"
      role="img"
      aria-label="QRIS"
      className={className}
    >
      <rect x="1" y="3" width="6" height="6" rx="1" stroke="#111210" strokeWidth="1.8" />
      <rect x="3" y="5" width="2" height="2" fill="#E31E24" />
      <rect x="1" y="13" width="6" height="6" rx="1" stroke="#111210" strokeWidth="1.8" />
      <rect x="10" y="3" width="6" height="6" rx="1" stroke="#111210" strokeWidth="1.8" />
      <path d="M10 13h3v3h-3zm4 3h2v3h-2zm-4 1h2v2h-2z" fill="#111210" />
      <text
        x="21"
        y="17.5"
        fill="#111210"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="15.5"
        letterSpacing="0.06em"
      >
        QRIS
      </text>
      <rect x="65" y="15.5" width="7" height="2.2" rx="1" fill="#E31E24" />
    </svg>
  )
}

export function GoPayLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 78 24"
      fill="none"
      role="img"
      aria-label="GoPay"
      className={className}
    >
      <circle cx="11" cy="12" r="9" fill="#00AED6" />
      <rect x="7" y="8.5" width="8" height="7" rx="2" fill="#FFFFFF" />
      <circle cx="12.6" cy="12" r="1.4" fill="#00AED6" />
      <text
        x="24"
        y="16.5"
        fill="#111210"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="13.5"
        letterSpacing="-0.03em"
      >
        gopay
      </text>
    </svg>
  )
}

export function OvoLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 54 24"
      fill="none"
      role="img"
      aria-label="OVO"
      className={className}
    >
      <rect x="1" y="2" width="52" height="20" rx="6" fill="#4C3494" />
      <text
        x="27"
        y="16.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="12.5"
        letterSpacing="0.06em"
      >
        OVO
      </text>
    </svg>
  )
}

export function DanaLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 74 24"
      fill="none"
      role="img"
      aria-label="DANA"
      className={className}
    >
      <circle cx="11" cy="12" r="9" fill="#118EEA" />
      <path
        d="M6.8 10.6c2.2-1.4 5.8-1.4 8.4 0v2.8c-2.6 1.4-6.2 1.4-8.4 0v-2.8z"
        fill="#FFFFFF"
      />
      <text
        x="24"
        y="16.4"
        fill="#118EEA"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="13.5"
        letterSpacing="0.03em"
      >
        DANA
      </text>
    </svg>
  )
}

export function ShopeePayLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 98 24"
      fill="none"
      role="img"
      aria-label="ShopeePay"
      className={className}
    >
      <rect x="1" y="4" width="18" height="17" rx="4" fill="#EE4D2D" />
      <path
        d="M6.8 4.5a3.2 3.2 0 0 1 6.4 0"
        stroke="#EE4D2D"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <text
        x="10"
        y="16.4"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="11.5"
      >
        S
      </text>
      <text
        x="23"
        y="16.2"
        fill="#EE4D2D"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="12.5"
        letterSpacing="-0.02em"
      >
        ShopeePay
      </text>
    </svg>
  )
}

export function BcaLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 64 24"
      fill="none"
      role="img"
      aria-label="BCA"
      className={className}
    >
      <rect x="1" y="3" width="18" height="18" rx="4" fill="#0060AF" />
      <path
        d="M6 12c0-2.5 1.8-4.5 4-4.5s4 2 4 4.5-1.8 4.5-4 4.5S6 14.5 6 12z"
        stroke="#FFFFFF"
        strokeWidth="1.7"
      />
      <circle cx="10" cy="12" r="1.5" fill="#FFFFFF" />
      <text
        x="23"
        y="16.8"
        fill="#0060AF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="15"
        letterSpacing="0.02em"
      >
        BCA
      </text>
    </svg>
  )
}

export function MandiriLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 78 24"
      fill="none"
      role="img"
      aria-label="Mandiri"
      className={className}
    >
      <path
        d="M44 5.5c7-3 17-3 26 .5-9-1-18-.5-26 1.5z"
        fill="#FFB81C"
      />
      <text
        x="3"
        y="17.5"
        fill="#003D79"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="14.5"
        letterSpacing="-0.02em"
      >
        mandiri
      </text>
    </svg>
  )
}

export function BniLogo({ height = 18, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 58 24"
      fill="none"
      role="img"
      aria-label="BNI"
      className={className}
    >
      <rect x="1" y="4" width="6" height="16" rx="2" fill="#F15A22" />
      <text
        x="11"
        y="17"
        fill="#005E6A"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="15.5"
        letterSpacing="0.03em"
      >
        BNI
      </text>
    </svg>
  )
}

export function JneLogo({ height = 20, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 60 24"
      fill="none"
      role="img"
      aria-label="JNE"
      className={className}
    >
      <rect x="1" y="2" width="58" height="20" rx="5" fill="#003399" />
      <path d="M4 18.5h52" stroke="#E31E24" strokeWidth="2.4" strokeLinecap="round" />
      <text
        x="30"
        y="15"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontStyle="italic"
        fontSize="13"
        letterSpacing="0.06em"
      >
        JNE
      </text>
    </svg>
  )
}

export function JntLogo({ height = 20, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 60 24"
      fill="none"
      role="img"
      aria-label="J&T Express"
      className={className}
    >
      <rect x="1" y="2" width="58" height="20" rx="5" fill="#E60012" />
      <text
        x="30"
        y="16"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="13"
        letterSpacing="0.03em"
      >
        J&amp;T
      </text>
    </svg>
  )
}

export function SicepatLogo({ height = 20, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 74 24"
      fill="none"
      role="img"
      aria-label="SiCepat"
      className={className}
    >
      <rect x="1" y="2" width="72" height="20" rx="5" fill="#D71920" />
      <path d="M8 9l4 3-4 3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <text
        x="43"
        y="15.8"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="11.2"
        letterSpacing="-0.01em"
      >
        SiCepat
      </text>
    </svg>
  )
}

export function GoSendLogo({ height = 20, className = '' }: LogoProps) {
  return (
    <svg
      height={height}
      viewBox="0 0 74 24"
      fill="none"
      role="img"
      aria-label="GoSend"
      className={className}
    >
      <rect x="1" y="2" width="72" height="20" rx="5" fill="#00AA13" />
      <circle cx="13" cy="12" r="4" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="13" cy="12" r="1.4" fill="#FFFFFF" />
      <text
        x="45"
        y="15.8"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Manrope, sans-serif"
        fontWeight="800"
        fontSize="11.2"
        letterSpacing="-0.01em"
      >
        GoSend
      </text>
    </svg>
  )
}

export function PaymentBrandLogo({
  brand,
  height = 18,
  className = '',
}: {
  brand: PaymentBrand
  height?: number
  className?: string
}) {
  switch (brand) {
    case 'QRIS':
      return <QrisLogo height={height} className={className} />
    case 'GoPay':
      return <GoPayLogo height={height} className={className} />
    case 'OVO':
      return <OvoLogo height={height} className={className} />
    case 'DANA':
      return <DanaLogo height={height} className={className} />
    case 'ShopeePay':
      return <ShopeePayLogo height={height} className={className} />
    case 'BCA':
      return <BcaLogo height={height} className={className} />
    case 'Mandiri':
      return <MandiriLogo height={height} className={className} />
    case 'BNI':
      return <BniLogo height={height} className={className} />
  }
}

/** Neutral mark for couriers Admin added that have no brand logo. */
function GenericCourierLogo({ height = 20, className = '', name = '' }: LogoProps & { name?: string }) {
  const initials = name.replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'KR'
  return (
    <svg height={height} viewBox="0 0 60 24" fill="none" role="img" aria-label={name || 'Kurir'} className={className}>
      <rect x="1" y="2" width="58" height="20" rx="5" fill="#111210" />
      <text x="30" y="16" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FAF9F6" fontFamily="Manrope, sans-serif">
        {initials}
      </text>
    </svg>
  )
}

export function CourierBrandLogo({
  courierId,
  name,
  height = 22,
  className = '',
}: {
  courierId: string
  name?: string
  height?: number
  className?: string
}) {
  switch (courierId) {
    case 'jne-reg':
      return <JneLogo height={height} className={className} />
    case 'jnt-exp':
      return <JntLogo height={height} className={className} />
    case 'sicepat-exp':
      return <SicepatLogo height={height} className={className} />
    case 'gosend-inst':
      return <GoSendLogo height={height} className={className} />
    default:
      return <GenericCourierLogo height={height} className={className} name={name} />
  }
}
