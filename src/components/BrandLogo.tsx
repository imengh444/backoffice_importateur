import logo from '../assets/logo.jpeg'

type BrandLogoProps = {
  className?: string
  alt?: string
}

export function BrandLogo({ className = '', alt = '' }: BrandLogoProps) {
  return <img className={`brand-logo ${className}`.trim()} src={logo} alt={alt} />
}
