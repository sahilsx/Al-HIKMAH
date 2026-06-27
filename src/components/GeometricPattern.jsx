import React from 'react';

export default function GeometricPattern({ opacity = 0.06, className = '' }) {
  return (
    <svg
      className={className}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id="islamic-star" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
          {/* 8-pointed star */}
          <g fill="none" stroke="#d4920f" strokeWidth="0.6" opacity={opacity}>
            {/* Outer octagon */}
            <polygon points="40,5 55,14 69,28 74,45 69,62 55,71 40,75 25,71 11,62 6,45 11,28 25,14" />
            {/* Inner star lines */}
            <line x1="40" y1="5" x2="40" y2="75" />
            <line x1="6" y1="45" x2="74" y2="45" />
            <line x1="11" y1="28" x2="69" y2="62" />
            <line x1="69" y1="28" x2="11" y2="62" />
            {/* Small center square */}
            <rect x="32" y="32" width="16" height="16" transform="rotate(45 40 40)" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#islamic-star)" />
    </svg>
  );
}
