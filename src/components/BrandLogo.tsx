import React from 'react';

interface BrandLogoProps {
  size?: number;
  rounded?: 'square' | 'circle';
  className?: string;
}

/**
 * Red SB mark requested for XYZ SoundBridge.
 * Renders as a crisp inline SVG so it scales cleanly across desktop, mobile, and exported assets.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 32,
  rounded = 'square',
  className = '',
}) => {
  const rx = rounded === 'circle' ? 32 : 16;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="XYZ SoundBridge SB logo"
      role="img"
    >
      <rect width="64" height="64" rx={rx} fill="#DC2626" />
      <text
        x="32"
        y="43"
        fill="#FFFFFF"
        fontFamily="Vazirmatn, system-ui, -apple-system, sans-serif"
        fontSize="29"
        fontWeight="800"
        letterSpacing="-1.2"
        textAnchor="middle"
      >
        SB
      </text>
    </svg>
  );
};
