import primaryLogo from '../../assets/logo/lillyphoria-primary.png';
import symbolLogo from '../../assets/logo/lillyphoria-symbol.png';
import monochromeLogo from '../../assets/logo/lillyphoria-monochrome.png';
import iconLogo from '../../assets/logo/lillyphoria-icon.png';

export type LogoVariant = 'primary' | 'symbol' | 'monochrome' | 'icon';
export type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  alt?: string;
  className?: string;
}

const VARIANT_SRC: Record<LogoVariant, string> = {
  primary: primaryLogo,
  symbol: symbolLogo,
  monochrome: monochromeLogo,
  icon: iconLogo,
};

const SIZE_CLASSES: Record<LogoVariant, Record<LogoSize, string>> = {
  primary: {
    sm: 'h-10 w-auto',
    md: 'h-12 w-auto',
    lg: 'h-16 w-auto',
    xl: 'h-20 w-auto',
  },
  monochrome: {
    sm: 'h-10 w-auto',
    md: 'h-12 w-auto',
    lg: 'h-16 w-auto',
    xl: 'h-20 w-auto',
  },
  symbol: {
    sm: 'h-7 w-auto',
    md: 'h-9 w-auto',
    lg: 'h-12 w-auto',
    xl: 'h-16 w-auto',
  },
  icon: {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
    xl: 'h-16 w-16',
  },
};

export function Logo({
  variant = 'primary',
  size = 'md',
  alt = 'LillyPhoria Digital Library',
  className = '',
}: LogoProps) {
  return (
    <img
      src={VARIANT_SRC[variant]}
      alt={alt}
      className={`shrink-0 object-contain select-none ${SIZE_CLASSES[variant][size]} ${className}`}
    />
  );
}
