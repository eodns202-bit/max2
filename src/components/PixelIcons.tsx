import React from 'react';
import { SettlementGrade } from '../types/settlement';

interface PixelIconProps {
  className?: string;
  size?: number;
}

/** 16x16 1-bit Pixel Trophy (최선 +2만) */
export const PixelTrophy: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Top rim */}
    <rect x="4" y="2" width="8" height="1" />
    {/* Cup body */}
    <rect x="4" y="3" width="8" height="4" />
    <rect x="5" y="7" width="6" height="2" />
    {/* Shine pixel cutout look via outer handles */}
    <rect x="2" y="3" width="2" height="1" />
    <rect x="2" y="4" width="1" height="2" />
    <rect x="3" y="6" width="1" height="1" />
    <rect x="12" y="3" width="2" height="1" />
    <rect x="13" y="4" width="1" height="2" />
    <rect x="12" y="6" width="1" height="1" />
    {/* Stem & pedestal */}
    <rect x="7" y="9" width="2" height="3" />
    <rect x="5" y="12" width="6" height="1" />
    <rect x="4" y="13" width="8" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Check Box (차선 +1만) */
export const PixelCheck: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Crisp box outline */}
    <rect x="2" y="2" width="12" height="1" />
    <rect x="2" y="13" width="12" height="1" />
    <rect x="2" y="2" width="1" height="12" />
    <rect x="13" y="2" width="1" height="12" />
    {/* Stepped checkmark */}
    <rect x="4" y="8" width="2" height="2" />
    <rect x="6" y="10" width="2" height="2" />
    <rect x="8" y="8" width="2" height="2" />
    <rect x="10" y="6" width="2" height="2" />
    <rect x="11" y="5" width="1" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Warning Triangle (차악 -1만) */
export const PixelWarning: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Triangle outline */}
    <rect x="7" y="2" width="2" height="1" />
    <rect x="6" y="3" width="1" height="2" />
    <rect x="9" y="3" width="1" height="2" />
    <rect x="5" y="5" width="1" height="2" />
    <rect x="10" y="5" width="1" height="2" />
    <rect x="4" y="7" width="1" height="2" />
    <rect x="11" y="7" width="1" height="2" />
    <rect x="3" y="9" width="1" height="2" />
    <rect x="12" y="9" width="1" height="2" />
    <rect x="2" y="11" width="1" height="2" />
    <rect x="13" y="11" width="1" height="2" />
    <rect x="2" y="13" width="12" height="1" />
    {/* Exclamation mark */}
    <rect x="7" y="6" width="2" height="4" />
    <rect x="7" y="11" width="2" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Skull (최악 -1만) */
export const PixelSkull: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Cranium outline & fill around eyes */}
    <rect x="5" y="2" width="6" height="1" />
    <rect x="3" y="3" width="10" height="2" />
    <rect x="2" y="5" width="12" height="1" />
    {/* Eye row with 2x2 cutouts at x=4..5 and x=10..11 */}
    <rect x="2" y="6" width="2" height="3" />
    <rect x="6" y="6" width="4" height="3" />
    <rect x="12" y="6" width="2" height="3" />
    {/* Cheeks & nose bridge */}
    <rect x="3" y="9" width="4" height="2" />
    <rect x="9" y="9" width="4" height="2" />
    <rect x="7" y="9" width="2" height="1" />
    {/* Jaw & teeth */}
    <rect x="4" y="11" width="8" height="1" />
    <rect x="4" y="12" width="2" height="2" />
    <rect x="7" y="12" width="2" height="2" />
    <rect x="10" y="12" width="2" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Calendar (일정 0원 — inspired by reference row 2 col 3-4) */
export const PixelCalendar: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Binding rings */}
    <rect x="4" y="1" width="2" height="2" />
    <rect x="10" y="1" width="2" height="2" />
    {/* Header bar */}
    <rect x="2" y="3" width="12" height="3" />
    {/* Outer frame */}
    <rect x="2" y="6" width="1" height="8" />
    <rect x="13" y="6" width="1" height="8" />
    <rect x="2" y="13" width="12" height="1" />
    {/* Date dots */}
    <rect x="4" y="8" width="2" height="1" />
    <rect x="7" y="8" width="2" height="1" />
    <rect x="10" y="8" width="2" height="1" />
    <rect x="4" y="10" width="2" height="1" />
    <rect x="7" y="10" width="2" height="1" />
    <rect x="10" y="10" width="2" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Solo Person (혼자였음 — inspired by reference row 6 col 3-4) */
export const PixelPerson: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Head */}
    <rect x="6" y="2" width="4" height="1" />
    <rect x="5" y="3" width="6" height="4" />
    <rect x="6" y="7" width="4" height="1" />
    {/* Shoulders & torso */}
    <rect x="4" y="9" width="8" height="1" />
    <rect x="3" y="10" width="10" height="4" />
    <rect x="4" y="14" width="8" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Two People (혼자가 아니었음) */
export const PixelPeople: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Left person */}
    <rect x="3" y="3" width="4" height="4" />
    <rect x="2" y="8" width="6" height="1" />
    <rect x="1" y="9" width="8" height="5" />
    {/* Right person */}
    <rect x="10" y="4" width="3" height="3" />
    <rect x="9" y="8" width="5" height="1" />
    <rect x="10" y="9" width="5" height="5" />
  </svg>
);

/** 16x16 1-bit Pixel Analog Clock set to 9:00 (inspired by reference row 9 col 5-6) */
export const PixelClock9: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Circle frame */}
    <rect x="5" y="1" width="6" height="1" />
    <rect x="3" y="2" width="2" height="1" />
    <rect x="11" y="2" width="2" height="1" />
    <rect x="2" y="3" width="1" height="2" />
    <rect x="13" y="3" width="1" height="2" />
    <rect x="1" y="5" width="1" height="6" />
    <rect x="14" y="5" width="1" height="6" />
    <rect x="2" y="11" width="1" height="2" />
    <rect x="13" y="11" width="1" height="2" />
    <rect x="3" y="13" width="2" height="1" />
    <rect x="11" y="13" width="2" height="1" />
    <rect x="5" y="14" width="6" height="1" />
    {/* Hands at 9:00 (minute hand up to 12, hour hand left to 9) */}
    <rect x="7" y="4" width="2" height="5" />
    <rect x="4" y="7" width="4" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Money Bag (inspired by reference row 7 col 9-10) */
export const PixelMoneyBag: React.FC<PixelIconProps> = ({ className = '', size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Bag tie */}
    <rect x="5" y="2" width="6" height="1" />
    <rect x="6" y="3" width="4" height="2" />
    {/* Pouch outline */}
    <rect x="4" y="5" width="8" height="1" />
    <rect x="3" y="6" width="1" height="2" />
    <rect x="12" y="6" width="1" height="2" />
    <rect x="2" y="8" width="1" height="4" />
    <rect x="13" y="8" width="1" height="4" />
    <rect x="3" y="12" width="1" height="1" />
    <rect x="12" y="12" width="1" height="1" />
    <rect x="4" y="13" width="8" height="1" />
    {/* Won / coin center dot */}
    <rect x="7" y="7" width="2" height="5" />
    <rect x="5" y="9" width="6" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Pencil (inspired by reference row 8 col 5-6) */
export const PixelPencil: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="11" y="2" width="3" height="3" />
    <rect x="9" y="4" width="3" height="3" />
    <rect x="7" y="6" width="3" height="3" />
    <rect x="5" y="8" width="3" height="3" />
    <rect x="3" y="10" width="3" height="3" />
    <rect x="2" y="12" width="2" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Trash Can (inspired by reference row 8 col 7-8) */
export const PixelTrash: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="6" y="2" width="4" height="1" />
    <rect x="2" y="3" width="12" height="2" />
    <rect x="3" y="5" width="1" height="9" />
    <rect x="12" y="5" width="1" height="9" />
    <rect x="3" y="13" width="10" height="1" />
    <rect x="6" y="7" width="1" height="5" />
    <rect x="9" y="7" width="1" height="5" />
  </svg>
);

/** 16x16 1-bit Pixel Chevron Left */
export const PixelArrowLeft: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="9" y="3" width="2" height="2" />
    <rect x="7" y="5" width="2" height="2" />
    <rect x="5" y="7" width="2" height="2" />
    <rect x="7" y="9" width="2" height="2" />
    <rect x="9" y="11" width="2" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Chevron Right */
export const PixelArrowRight: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="5" y="3" width="2" height="2" />
    <rect x="7" y="5" width="2" height="2" />
    <rect x="9" y="7" width="2" height="2" />
    <rect x="7" y="9" width="2" height="2" />
    <rect x="5" y="11" width="2" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Close (X) */
export const PixelClose: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="3" y="3" width="2" height="2" />
    <rect x="11" y="3" width="2" height="2" />
    <rect x="5" y="5" width="2" height="2" />
    <rect x="9" y="5" width="2" height="2" />
    <rect x="7" y="7" width="2" height="2" />
    <rect x="5" y="9" width="2" height="2" />
    <rect x="9" y="9" width="2" height="2" />
    <rect x="3" y="11" width="2" height="2" />
    <rect x="11" y="11" width="2" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Contrast / Half-Moon (Light/Dark invert) */
export const PixelContrast: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="5" y="1" width="6" height="1" />
    <rect x="3" y="2" width="2" height="1" />
    <rect x="11" y="2" width="2" height="1" />
    <rect x="2" y="3" width="1" height="2" />
    <rect x="13" y="3" width="1" height="2" />
    <rect x="1" y="5" width="1" height="6" />
    <rect x="14" y="5" width="1" height="6" />
    <rect x="2" y="11" width="1" height="2" />
    <rect x="13" y="11" width="1" height="2" />
    <rect x="3" y="13" width="2" height="1" />
    <rect x="11" y="13" width="2" height="1" />
    <rect x="5" y="14" width="6" height="1" />
    {/* Right half filled */}
    <rect x="8" y="2" width="3" height="12" />
    <rect x="11" y="3" width="2" height="10" />
    <rect x="13" y="5" width="1" height="6" />
  </svg>
);

/** 16x16 1-bit Pixel Dumbbell (운동 탭) */
export const PixelDumbbell: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Left outer & inner plates */}
    <rect x="1" y="6" width="2" height="4" />
    <rect x="3" y="4" width="2" height="8" />
    {/* Center bar */}
    <rect x="5" y="7" width="6" height="2" />
    {/* Right inner & outer plates */}
    <rect x="11" y="4" width="2" height="8" />
    <rect x="13" y="6" width="2" height="4" />
  </svg>
);

/** 16x16 1-bit Pixel Plus Box (+a 탭) */
export const PixelPlusBox: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    <rect x="2" y="2" width="12" height="1" />
    <rect x="2" y="13" width="12" height="1" />
    <rect x="2" y="2" width="1" height="12" />
    <rect x="13" y="2" width="1" height="12" />
    {/* Plus cross */}
    <rect x="7" y="5" width="2" height="6" />
    <rect x="5" y="7" width="6" height="2" />
  </svg>
);

/** 16x16 1-bit Pixel Bag / Wishlist icon */
export const PixelBag: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Handle */}
    <rect x="6" y="2" width="4" height="1" />
    <rect x="5" y="3" width="1" height="2" />
    <rect x="10" y="3" width="1" height="2" />
    {/* Bag body */}
    <rect x="3" y="5" width="10" height="1" />
    <rect x="3" y="5" width="1" height="9" />
    <rect x="12" y="5" width="1" height="9" />
    <rect x="3" y="13" width="10" height="1" />
    <rect x="6" y="8" width="4" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Download / Install icon */
export const PixelDownload: React.FC<PixelIconProps> = ({ className = '', size = 16 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Down arrow */}
    <rect x="7" y="2" width="2" height="7" />
    <rect x="5" y="7" width="6" height="1" />
    <rect x="6" y="8" width="4" height="1" />
    <rect x="7" y="9" width="2" height="1" />
    {/* Base tray */}
    <rect x="2" y="11" width="1" height="3" />
    <rect x="13" y="11" width="1" height="3" />
    <rect x="2" y="13" width="12" height="1" />
  </svg>
);

/** 16x16 1-bit Pixel Dice icon (메뉴 랜덤 게임) */
export const PixelDice: React.FC<PixelIconProps> = ({ className = '', size = 18 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="currentColor"
    shapeRendering="crispEdges"
    aria-hidden="true"
    className={className}
  >
    {/* Outer frame */}
    <rect x="2" y="2" width="12" height="1" />
    <rect x="2" y="13" width="12" height="1" />
    <rect x="2" y="2" width="1" height="12" />
    <rect x="13" y="2" width="1" height="12" />
    {/* Five pips */}
    <rect x="4" y="4" width="2" height="2" />
    <rect x="10" y="4" width="2" height="2" />
    <rect x="7" y="7" width="2" height="2" />
    <rect x="4" y="10" width="2" height="2" />
    <rect x="10" y="10" width="2" height="2" />
  </svg>
);

/** Render the matching 1-bit pixel icon for a SettlementGrade */
export const GradePixelIcon: React.FC<{
  grade: SettlementGrade;
  size?: number;
  className?: string;
}> = ({ grade, size = 18, className = '' }) => {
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
