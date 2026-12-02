import React from 'react';

export const DottedDivider: React.FC<{ className?: string }> = ({ className = '' }) => {
  return <div className={`w-full border-t border-dotted border-[#2A2A2A] ${className}`} aria-hidden="true" />;
};
