import React from 'react';
import logoImg from '../images/logo.png';

interface BrandMarkProps {
  size?: number;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 30, className = '' }) => (
  <span
    style={{ width: size, height: size }}
    className={`inline-flex items-center justify-center shrink-0 overflow-hidden select-none ${className}`}
  >
    <img
      src={logoImg}
      alt="CertiFlow"
      width={size}
      height={size}
      className="w-full h-full object-contain scale-[1.85]"
    />
  </span>
);
