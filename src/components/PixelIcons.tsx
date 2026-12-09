import React from 'react';
import { SettlementGrade } from '../types/settlement';

interface PixelIconProps {
  className?: string;
  size?: number;
}

/**
 * 24x24 High-Resolution Grayscale Pixel Art Icon Set
 * Crafted with crisp 1px dark outline (opacity 1), deep shading (0.62),
 * mid-tone body fill (0.30), and subtle highlight (0.12) — strictly grayscale
 * and automatically adaptive to light, dark, and inverted active surfaces.
 */

/** 24x24 Grayscale Pixel Trophy (최선 +2만) */
export const PixelTrophy: React.FC<PixelIconProps> = ({ className = '', size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Mid-tone cup & base fill */}
    <rect x="6" y="4" width="12" height="7" opacity="0.30" />
    <rect x="7" y="11" width="10" height="2" opacity="0.30" />
    <rect x="9" y="13" width="6" height="1" opacity="0.30" />
    <rect x="10" y="14" width="4" height="4" opacity="0.30" />
    <rect x="7" y="19" width="10" height="2" opacity="0.30" />
    {/* Right-side deep shading */}
    <rect x="14" y="4" width="4" height="7" opacity="0.32" />
    <rect x="13" y="11" width="4" height="2" opacity="0.32" />
    <rect x="12" y="14" width="2" height="4" opacity="0.32" />
    <rect x="13" y="19" width="4" height="2" opacity="0.32" />
    {/* Specular left highlight stripe */}
    <rect x="8" y="5" width="2" height="4" opacity="0.14" />
    {/* 1px crisp dark outline */}
    <rect x="5" y="3" width="14" height="1" />
    <rect x="5" y="4" width="1" height="7" />
    <rect x="18" y="4" width="1" height="7" />
    <rect x="6" y="11" width="1" height="2" />
    <rect x="17" y="11" width="1" height="2" />
    <rect x="7" y="13" width="2" height="1" />
    <rect x="15" y="13" width="2" height="1" />
    <rect x="9" y="14" width="6" height="1" />
    {/* Left handle */}
    <rect x="2" y="5" width="3" height="1" />
    <rect x="2" y="6" width="1" height="4" />
    <rect x="3" y="10" width="2" height="1" />
    <rect x="3" y="6" width="2" height="4" opacity="0.22" />
    {/* Right handle */}
    <rect x="19" y="5" width="3" height="1" />
    <rect x="21" y="6" width="1" height="4" />
    <rect x="19" y="10" width="2" height="1" />
    <rect x="19" y="6" width="2" height="4" opacity="0.22" />
    {/* Stem & pedestal outline */}
    <rect x="10" y="15" width="1" height="3" />
    <rect x="13" y="15" width="1" height="3" />
    <rect x="7" y="18" width="10" height="1" />
    <rect x="6" y="19" width="1" height="2" />
    <rect x="17" y="19" width="1" height="2" />
    <rect x="5" y="21" width="14" height="1" />
    {/* Center star pip */}
    <rect x="11" y="7" width="2" height="2" opacity="0.72" />
  </svg>
);

/** 24x24 Grayscale Pixel Check Box (차선 +1만) */
export const PixelCheck: React.FC<PixelIconProps> = ({ className = '', size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Inner face tone */}
    <rect x="4" y="4" width="16" height="16" opacity="0.18" />
    <rect x="4" y="17" width="16" height="3" opacity="0.22" />
    <rect x="17" y="4" width="3" height="16" opacity="0.22" />
    {/* Crisp 1px outer frame */}
    <rect x="4" y="3" width="16" height="1" />
    <rect x="4" y="20" width="16" height="1" />
    <rect x="3" y="4" width="1" height="16" />
    <rect x="20" y="4" width="1" height="16" />
    {/* Stepped high-res checkmark */}
    <rect x="6" y="12" width="2" height="2" />
    <rect x="8" y="14" width="2" height="2" />
    <rect x="10" y="15" width="2" height="2" />
    <rect x="12" y="13" width="2" height="2" />
    <rect x="14" y="11" width="2" height="2" />
    <rect x="16" y="9" width="2" height="2" />
    <rect x="17" y="8" width="1" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Warning Triangle (차악 -1만) */
export const PixelWarning: React.FC<PixelIconProps> = ({ className = '', size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Shaded triangle body */}
    <rect x="11" y="5" width="2" height="2" opacity="0.28" />
    <rect x="10" y="7" width="4" height="2" opacity="0.28" />
    <rect x="9" y="9" width="6" height="2" opacity="0.28" />
    <rect x="8" y="11" width="8" height="2" opacity="0.28" />
    <rect x="7" y="13" width="10" height="2" opacity="0.28" />
    <rect x="6" y="15" width="12" height="2" opacity="0.28" />
    <rect x="5" y="17" width="14" height="3" opacity="0.34" />
    {/* Right-side shadow accent */}
    <rect x="14" y="11" width="2" height="8" opacity="0.22" />
    <rect x="16" y="15" width="2" height="4" opacity="0.22" />
    {/* 1px stepped outline */}
    <rect x="11" y="3" width="2" height="2" />
    <rect x="10" y="5" width="1" height="2" />
    <rect x="13" y="5" width="1" height="2" />
    <rect x="9" y="7" width="1" height="2" />
    <rect x="14" y="7" width="1" height="2" />
    <rect x="8" y="9" width="1" height="2" />
    <rect x="15" y="9" width="1" height="2" />
    <rect x="7" y="11" width="1" height="2" />
    <rect x="16" y="11" width="1" height="2" />
    <rect x="6" y="13" width="1" height="2" />
    <rect x="17" y="13" width="1" height="2" />
    <rect x="5" y="15" width="1" height="2" />
    <rect x="18" y="15" width="1" height="2" />
    <rect x="4" y="17" width="1" height="3" />
    <rect x="19" y="17" width="1" height="3" />
    <rect x="4" y="20" width="16" height="1" />
    {/* Exclamation */}
    <rect x="11" y="9" width="2" height="6" />
    <rect x="11" y="17" width="2" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Skull (최악 -2만) */
export const PixelSkull: React.FC<PixelIconProps> = ({ className = '', size = 22 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Cranium body fill */}
    <rect x="6" y="4" width="12" height="11" opacity="0.26" />
    <rect x="5" y="6" width="14" height="8" opacity="0.26" />
    <rect x="7" y="15" width="10" height="4" opacity="0.26" />
    {/* Right cheek & brow shade */}
    <rect x="15" y="5" width="3" height="10" opacity="0.26" />
    <rect x="14" y="15" width="3" height="4" opacity="0.26" />
    {/* Crisp 1px outline */}
    <rect x="7" y="3" width="10" height="1" />
    <rect x="5" y="4" width="2" height="1" />
    <rect x="17" y="4" width="2" height="1" />
    <rect x="4" y="5" width="1" height="10" />
    <rect x="19" y="5" width="1" height="10" />
    <rect x="5" y="15" width="2" height="1" />
    <rect x="17" y="15" width="2" height="1" />
    <rect x="6" y="16" width="1" height="4" />
    <rect x="17" y="16" width="1" height="4" />
    <rect x="7" y="20" width="10" height="1" />
    {/* Eye sockets */}
    <rect x="7" y="9" width="3" height="3" />
    <rect x="14" y="9" width="3" height="3" />
    {/* Nose & teeth */}
    <rect x="11" y="13" width="2" height="2" />
    <rect x="9" y="17" width="1" height="3" />
    <rect x="12" y="17" width="1" height="3" />
    <rect x="15" y="17" width="1" height="3" />
  </svg>
);

/** 24x24 Grayscale Pixel Calendar (Log 탭 / 일정) */
export const PixelCalendar: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Top header band shaded */}
    <rect x="4" y="5" width="16" height="4" opacity="0.62" />
    {/* Paper body fill */}
    <rect x="4" y="9" width="16" height="11" opacity="0.16" />
    <rect x="17" y="9" width="3" height="11" opacity="0.20" />
    <rect x="4" y="18" width="16" height="2" opacity="0.20" />
    {/* Binding rings */}
    <rect x="7" y="2" width="2" height="4" />
    <rect x="15" y="2" width="2" height="4" />
    {/* Crisp 1px outer frame */}
    <rect x="4" y="4" width="16" height="1" />
    <rect x="4" y="9" width="16" height="1" />
    <rect x="4" y="20" width="16" height="1" />
    <rect x="3" y="5" width="1" height="15" />
    <rect x="20" y="5" width="1" height="15" />
    {/* Crisp 3x2 date grid */}
    <rect x="6" y="12" width="2" height="2" opacity="0.78" />
    <rect x="11" y="12" width="2" height="2" opacity="0.78" />
    <rect x="16" y="12" width="2" height="2" opacity="0.78" />
    <rect x="6" y="16" width="2" height="2" opacity="0.78" />
    <rect x="11" y="16" width="2" height="2" />
    <rect x="16" y="16" width="2" height="2" opacity="0.45" />
  </svg>
);

/** 24x24 Grayscale Pixel Person (계정 / 혼자) */
export const PixelPerson: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Head fill + right shade */}
    <rect x="9" y="4" width="6" height="6" opacity="0.30" />
    <rect x="13" y="4" width="2" height="6" opacity="0.32" />
    {/* Torso fill + right shade */}
    <rect x="5" y="14" width="14" height="6" opacity="0.30" />
    <rect x="15" y="14" width="4" height="6" opacity="0.32" />
    {/* Head 1px outline */}
    <rect x="9" y="3" width="6" height="1" />
    <rect x="8" y="4" width="1" height="6" />
    <rect x="15" y="4" width="1" height="6" />
    <rect x="9" y="10" width="6" height="1" />
    {/* Shoulders & torso 1px outline */}
    <rect x="6" y="13" width="12" height="1" />
    <rect x="5" y="14" width="1" height="1" />
    <rect x="18" y="14" width="1" height="1" />
    <rect x="4" y="15" width="1" height="5" />
    <rect x="19" y="15" width="1" height="5" />
    <rect x="5" y="20" width="14" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Two People (약속 / 혼자가 아니었음) */
export const PixelPeople: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Back right person fill */}
    <rect x="14" y="6" width="5" height="5" opacity="0.24" />
    <rect x="13" y="14" width="8" height="5" opacity="0.24" />
    {/* Back person outline */}
    <rect x="15" y="5" width="4" height="1" />
    <rect x="14" y="6" width="1" height="4" />
    <rect x="19" y="6" width="1" height="4" />
    <rect x="15" y="10" width="4" height="1" />
    <rect x="15" y="13" width="5" height="1" />
    <rect x="20" y="14" width="1" height="5" />
    <rect x="15" y="19" width="6" height="1" />
    {/* Front left person fill + shade */}
    <rect x="6" y="5" width="6" height="6" opacity="0.34" />
    <rect x="10" y="5" width="2" height="6" opacity="0.28" />
    <rect x="4" y="14" width="10" height="6" opacity="0.34" />
    <rect x="11" y="14" width="3" height="6" opacity="0.28" />
    {/* Front person crisp outline */}
    <rect x="6" y="4" width="6" height="1" />
    <rect x="5" y="5" width="1" height="6" />
    <rect x="12" y="5" width="1" height="6" />
    <rect x="6" y="11" width="6" height="1" />
    <rect x="4" y="13" width="10" height="1" />
    <rect x="3" y="14" width="1" height="6" />
    <rect x="14" y="14" width="1" height="6" />
    <rect x="4" y="20" width="10" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Analog Clock set to 9:00 (Today 탭) */
export const PixelClock9: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Soft clock face tone */}
    <rect x="6" y="5" width="12" height="14" opacity="0.16" />
    <rect x="5" y="6" width="14" height="12" opacity="0.16" />
    {/* Subtle bottom-right inner rim shade */}
    <rect x="16" y="7" width="2" height="10" opacity="0.22" />
    <rect x="7" y="17" width="10" height="2" opacity="0.22" />
    {/* Crisp 1px pixel circle outline */}
    <rect x="8" y="3" width="8" height="1" />
    <rect x="6" y="4" width="2" height="1" />
    <rect x="16" y="4" width="2" height="1" />
    <rect x="5" y="5" width="1" height="1" />
    <rect x="18" y="5" width="1" height="1" />
    <rect x="4" y="6" width="1" height="2" />
    <rect x="19" y="6" width="1" height="2" />
    <rect x="3" y="8" width="1" height="8" />
    <rect x="20" y="8" width="1" height="8" />
    <rect x="4" y="16" width="1" height="2" />
    <rect x="19" y="16" width="1" height="2" />
    <rect x="5" y="18" width="1" height="1" />
    <rect x="18" y="18" width="1" height="1" />
    <rect x="6" y="19" width="2" height="1" />
    <rect x="16" y="19" width="2" height="1" />
    <rect x="8" y="20" width="8" height="1" />
    {/* Dial ticks */}
    <rect x="11" y="5" width="2" height="1" opacity="0.55" />
    <rect x="18" y="11" width="1" height="2" opacity="0.55" />
    <rect x="11" y="18" width="2" height="1" opacity="0.55" />
    {/* Hands at 9:00 */}
    <rect x="11" y="7" width="2" height="6" />
    <rect x="6" y="11" width="6" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Money Bag (Money 탭) */
export const PixelMoneyBag: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Pouch body fill */}
    <rect x="9" y="4" width="6" height="3" opacity="0.34" />
    <rect x="6" y="9" width="12" height="11" opacity="0.28" />
    <rect x="5" y="11" width="14" height="7" opacity="0.28" />
    {/* Right-side volumetric shading */}
    <rect x="14" y="9" width="4" height="10" opacity="0.26" />
    <rect x="17" y="11" width="2" height="7" opacity="0.26" />
    <rect x="6" y="18" width="12" height="2" opacity="0.24" />
    {/* Crisp 1px outline */}
    <rect x="8" y="3" width="8" height="1" />
    <rect x="8" y="4" width="1" height="2" />
    <rect x="15" y="4" width="1" height="2" />
    <rect x="9" y="6" width="6" height="2" />
    <rect x="7" y="8" width="10" height="1" />
    <rect x="5" y="9" width="2" height="2" />
    <rect x="17" y="9" width="2" height="2" />
    <rect x="4" y="11" width="1" height="7" />
    <rect x="19" y="11" width="1" height="7" />
    <rect x="5" y="18" width="1" height="2" />
    <rect x="18" y="18" width="1" height="2" />
    <rect x="6" y="20" width="12" height="1" />
    {/* Crisp pixel ₩ / $ emblem */}
    <rect x="11" y="10" width="2" height="8" />
    <rect x="8" y="12" width="8" height="1" />
    <rect x="8" y="15" width="8" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Pencil (수정) */
export const PixelPencil: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Body fill */}
    <rect x="15" y="5" width="4" height="4" opacity="0.40" />
    <rect x="12" y="8" width="4" height="4" opacity="0.32" />
    <rect x="9" y="11" width="4" height="4" opacity="0.32" />
    <rect x="6" y="14" width="4" height="4" opacity="0.28" />
    {/* 1px stepped diagonal outline */}
    <rect x="16" y="3" width="3" height="1" />
    <rect x="19" y="4" width="1" height="2" />
    <rect x="20" y="6" width="1" height="3" />
    <rect x="14" y="4" width="2" height="1" />
    <rect x="12" y="6" width="2" height="2" />
    <rect x="10" y="8" width="2" height="2" />
    <rect x="8" y="10" width="2" height="2" />
    <rect x="6" y="12" width="2" height="2" />
    <rect x="4" y="14" width="2" height="3" />
    <rect x="18" y="9" width="2" height="1" />
    <rect x="16" y="10" width="2" height="2" />
    <rect x="14" y="12" width="2" height="2" />
    <rect x="12" y="14" width="2" height="2" />
    <rect x="10" y="16" width="2" height="2" />
    <rect x="7" y="18" width="3" height="2" />
    {/* Tip */}
    <rect x="3" y="17" width="4" height="4" />
  </svg>
);

/** 24x24 Grayscale Pixel Trash Can (삭제) */
export const PixelTrash: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Bin body fill + right shading */}
    <rect x="6" y="8" width="12" height="12" opacity="0.26" />
    <rect x="14" y="8" width="4" height="12" opacity="0.26" />
    {/* Lid & handle */}
    <rect x="9" y="3" width="6" height="1" />
    <rect x="9" y="4" width="1" height="2" />
    <rect x="14" y="4" width="1" height="2" />
    <rect x="4" y="6" width="16" height="2" />
    {/* Bin outline */}
    <rect x="5" y="8" width="1" height="12" />
    <rect x="18" y="8" width="1" height="12" />
    <rect x="6" y="20" width="12" height="1" />
    {/* Vertical ribs */}
    <rect x="9" y="10" width="1" height="8" opacity="0.80" />
    <rect x="12" y="10" width="1" height="8" opacity="0.80" />
    <rect x="15" y="10" width="1" height="8" opacity="0.80" />
  </svg>
);

/** 24x24 Grayscale Pixel Chevron Left */
export const PixelArrowLeft: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Soft shadow trail */}
    <rect x="15" y="6" width="2" height="2" opacity="0.28" />
    <rect x="13" y="8" width="2" height="2" opacity="0.28" />
    <rect x="11" y="10" width="2" height="4" opacity="0.28" />
    <rect x="13" y="14" width="2" height="2" opacity="0.28" />
    <rect x="15" y="16" width="2" height="2" opacity="0.28" />
    {/* Crisp chevron */}
    <rect x="13" y="5" width="2" height="2" />
    <rect x="11" y="7" width="2" height="2" />
    <rect x="9" y="9" width="2" height="2" />
    <rect x="7" y="11" width="2" height="2" />
    <rect x="9" y="13" width="2" height="2" />
    <rect x="11" y="15" width="2" height="2" />
    <rect x="13" y="17" width="2" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Chevron Right */
export const PixelArrowRight: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Soft shadow trail */}
    <rect x="7" y="6" width="2" height="2" opacity="0.28" />
    <rect x="9" y="8" width="2" height="2" opacity="0.28" />
    <rect x="11" y="10" width="2" height="4" opacity="0.28" />
    <rect x="9" y="14" width="2" height="2" opacity="0.28" />
    <rect x="7" y="16" width="2" height="2" opacity="0.28" />
    {/* Crisp chevron */}
    <rect x="9" y="5" width="2" height="2" />
    <rect x="11" y="7" width="2" height="2" />
    <rect x="13" y="9" width="2" height="2" />
    <rect x="15" y="11" width="2" height="2" />
    <rect x="13" y="13" width="2" height="2" />
    <rect x="11" y="15" width="2" height="2" />
    <rect x="9" y="17" width="2" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Close (X) */
export const PixelClose: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="5" y="5" width="2" height="2" />
    <rect x="17" y="5" width="2" height="2" />
    <rect x="7" y="7" width="2" height="2" />
    <rect x="15" y="7" width="2" height="2" />
    <rect x="9" y="9" width="2" height="2" />
    <rect x="13" y="9" width="2" height="2" />
    <rect x="11" y="11" width="2" height="2" />
    <rect x="9" y="13" width="2" height="2" />
    <rect x="13" y="13" width="2" height="2" />
    <rect x="7" y="15" width="2" height="2" />
    <rect x="15" y="15" width="2" height="2" />
    <rect x="5" y="17" width="2" height="2" />
    <rect x="17" y="17" width="2" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Contrast (라이트/다크 전환) */
export const PixelContrast: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Left subtle light half */}
    <rect x="5" y="6" width="7" height="12" opacity="0.16" />
    {/* Right dark filled half */}
    <rect x="12" y="4" width="4" height="16" opacity="0.88" />
    <rect x="16" y="5" width="2" height="14" opacity="0.88" />
    <rect x="18" y="7" width="2" height="10" opacity="0.88" />
    {/* Crisp 1px outer circle */}
    <rect x="8" y="3" width="8" height="1" />
    <rect x="6" y="4" width="2" height="1" />
    <rect x="16" y="4" width="2" height="1" />
    <rect x="5" y="5" width="1" height="1" />
    <rect x="18" y="5" width="1" height="1" />
    <rect x="4" y="6" width="1" height="2" />
    <rect x="19" y="6" width="1" height="2" />
    <rect x="3" y="8" width="1" height="8" />
    <rect x="20" y="8" width="1" height="8" />
    <rect x="4" y="16" width="1" height="2" />
    <rect x="19" y="16" width="1" height="2" />
    <rect x="5" y="18" width="1" height="1" />
    <rect x="18" y="18" width="1" height="1" />
    <rect x="6" y="19" width="2" height="1" />
    <rect x="16" y="19" width="2" height="1" />
    <rect x="8" y="20" width="8" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Dumbbell (Gym 탭) */
export const PixelDumbbell: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Plate fills + bottom shading */}
    <rect x="3" y="9" width="2" height="6" opacity="0.34" />
    <rect x="6" y="6" width="2" height="12" opacity="0.40" />
    <rect x="16" y="6" width="2" height="12" opacity="0.40" />
    <rect x="19" y="9" width="2" height="6" opacity="0.34" />
    <rect x="6" y="14" width="2" height="4" opacity="0.34" />
    <rect x="16" y="14" width="2" height="4" opacity="0.34" />
    {/* Center bar fill */}
    <rect x="9" y="11" width="6" height="2" opacity="0.48" />
    {/* 1px crisp outlines */}
    {/* Left outer plate */}
    <rect x="2" y="8" width="3" height="1" />
    <rect x="2" y="15" width="3" height="1" />
    <rect x="2" y="9" width="1" height="6" />
    {/* Left inner plate */}
    <rect x="5" y="5" width="4" height="1" />
    <rect x="5" y="18" width="4" height="1" />
    <rect x="5" y="6" width="1" height="12" />
    <rect x="8" y="6" width="1" height="12" />
    {/* Center bar */}
    <rect x="9" y="10" width="6" height="1" />
    <rect x="9" y="13" width="6" height="1" />
    {/* Right inner plate */}
    <rect x="15" y="5" width="4" height="1" />
    <rect x="15" y="18" width="4" height="1" />
    <rect x="15" y="6" width="1" height="12" />
    <rect x="18" y="6" width="1" height="12" />
    {/* Right outer plate */}
    <rect x="19" y="8" width="3" height="1" />
    <rect x="19" y="15" width="3" height="1" />
    <rect x="21" y="9" width="1" height="6" />
  </svg>
);

/** 24x24 Grayscale Pixel Plus Box (+a 탭) */
export const PixelPlusBox: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Inner face + bottom/right shade */}
    <rect x="4" y="4" width="16" height="16" opacity="0.18" />
    <rect x="4" y="17" width="16" height="3" opacity="0.22" />
    <rect x="17" y="4" width="3" height="16" opacity="0.22" />
    {/* Crisp 1px frame */}
    <rect x="4" y="3" width="16" height="1" />
    <rect x="4" y="20" width="16" height="1" />
    <rect x="3" y="4" width="1" height="16" />
    <rect x="20" y="4" width="1" height="16" />
    {/* Plus cross */}
    <rect x="11" y="7" width="2" height="10" />
    <rect x="7" y="11" width="10" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Bag */
export const PixelBag: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Body fill + right shade */}
    <rect x="5" y="9" width="14" height="11" opacity="0.28" />
    <rect x="15" y="9" width="4" height="11" opacity="0.26" />
    <rect x="5" y="18" width="14" height="2" opacity="0.22" />
    {/* Handle */}
    <rect x="9" y="3" width="6" height="1" />
    <rect x="8" y="4" width="1" height="4" />
    <rect x="15" y="4" width="1" height="4" />
    {/* Bag outline */}
    <rect x="4" y="8" width="16" height="1" />
    <rect x="4" y="9" width="1" height="11" />
    <rect x="19" y="9" width="1" height="11" />
    <rect x="4" y="20" width="16" height="1" />
    {/* Clasp */}
    <rect x="9" y="12" width="6" height="2" opacity="0.72" />
  </svg>
);

/** 24x24 Grayscale Pixel Download / Install */
export const PixelDownload: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Tray shadow */}
    <rect x="4" y="17" width="16" height="3" opacity="0.24" />
    {/* Arrow shaft & head */}
    <rect x="11" y="3" width="2" height="10" />
    <rect x="7" y="10" width="10" height="2" />
    <rect x="9" y="12" width="6" height="2" />
    <rect x="11" y="14" width="2" height="2" />
    {/* Tray outline */}
    <rect x="3" y="16" width="1" height="5" />
    <rect x="20" y="16" width="1" height="5" />
    <rect x="4" y="20" width="16" height="1" />
  </svg>
);

/** 24x24 Grayscale Pixel Dice (메뉴 랜덤 게임) */
export const PixelDice: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Cube body + right/bottom depth */}
    <rect x="4" y="4" width="16" height="16" opacity="0.20" />
    <rect x="17" y="4" width="3" height="16" opacity="0.26" />
    <rect x="4" y="17" width="16" height="3" opacity="0.26" />
    {/* Crisp 1px rounded-corner pixel frame */}
    <rect x="5" y="3" width="14" height="1" />
    <rect x="5" y="20" width="14" height="1" />
    <rect x="3" y="5" width="1" height="14" />
    <rect x="20" y="5" width="1" height="14" />
    <rect x="4" y="4" width="1" height="1" />
    <rect x="19" y="4" width="1" height="1" />
    <rect x="4" y="19" width="1" height="1" />
    <rect x="19" y="19" width="1" height="1" />
    {/* Five crisp pips */}
    <rect x="7" y="7" width="2" height="2" />
    <rect x="15" y="7" width="2" height="2" />
    <rect x="11" y="11" width="2" height="2" />
    <rect x="7" y="15" width="2" height="2" />
    <rect x="15" y="15" width="2" height="2" />
  </svg>
);

/** 24x24 Grayscale Pixel Spreadsheet (Google Sheets 연동) */
export const PixelSheet: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Sheet header & body fill */}
    <rect x="5" y="4" width="10" height="4" opacity="0.45" />
    <rect x="5" y="8" width="14" height="12" opacity="0.18" />
    <rect x="16" y="8" width="3" height="12" opacity="0.22" />
    {/* Folded dog-ear corner */}
    <rect x="15" y="4" width="1" height="4" />
    <rect x="15" y="7" width="4" height="1" />
    <rect x="16" y="4" width="1" height="1" />
    <rect x="17" y="5" width="1" height="1" />
    <rect x="18" y="6" width="1" height="1" />
    {/* Crisp 1px page outline */}
    <rect x="4" y="3" width="12" height="1" />
    <rect x="4" y="4" width="1" height="16" />
    <rect x="19" y="7" width="1" height="13" />
    <rect x="4" y="20" width="16" height="1" />
    {/* Inner spreadsheet table cells */}
    <rect x="7" y="11" width="10" height="1" opacity="0.80" />
    <rect x="7" y="14" width="10" height="1" opacity="0.80" />
    <rect x="7" y="17" width="10" height="1" opacity="0.80" />
    <rect x="7" y="11" width="1" height="7" opacity="0.80" />
    <rect x="11" y="11" width="1" height="7" opacity="0.80" />
    <rect x="16" y="11" width="1" height="7" opacity="0.80" />
  </svg>
);

/** Render the matching 24x24 grayscale pixel sprite for a SettlementGrade */
export const GradePixelIcon: React.FC<{
  grade: SettlementGrade;
  size?: number;
  className?: string;
}> = ({ grade, size = 20, className = '' }) => {
  switch (grade) {
    case 'best':
      return <PixelTrophy size={size} className={className} />;
    case 'second':
      return <PixelCheck size={size} className={className} />;
    case 'third':
      return <PixelWarning size={size} className={className} />;
    case 'worst':
      return <PixelSkull size={size} className={className} />;
    case 'social':
      return <PixelCalendar size={size} className={className} />;
  }
};
