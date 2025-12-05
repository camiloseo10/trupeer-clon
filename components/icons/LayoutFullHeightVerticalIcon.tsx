import React from 'react';

export const LayoutFullHeightVerticalIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <rect x="3" y="5" width="18" height="14" rx="1" stroke="currentColor" strokeWidth="1.5" />
    <path d="M16 5V19" stroke="currentColor" strokeWidth="1.5" />
    <rect x="16" y="5" width="5" height="14" fill="currentColor" fillOpacity="0.2" />
  </svg>
);
