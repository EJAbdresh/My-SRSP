import React from 'react';

interface LogoProps {
  onClick?: () => void;
}

export const Logo: React.FC<LogoProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#F5F5F5]"
      aria-label="MYSQL ADMINPRO басты беті"
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 26 26"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 text-[#F5F5F5]"
        aria-hidden="true"
      >
        <rect x="1.5" y="1.5" width="23" height="23" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 19V7L13 13L20 7V19" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 19H17" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="flex flex-col leading-none tracking-[0.14em] uppercase">
        <span className="font-pixel text-[11px] text-[#F5F5F5] group-hover:text-white transition-colors">
          MYSQL
        </span>
        <span className="font-mono text-[10px] font-semibold text-[#888888] tracking-[0.22em] mt-1 group-hover:text-[#D4D4D4] transition-colors">
          ADMINPRO
        </span>
      </span>
    </button>
  );
};
