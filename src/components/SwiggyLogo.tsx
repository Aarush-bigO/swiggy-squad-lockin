import React from "react";

interface BrandLogoProps {
  variant?: "orange" | "white";
  size?: "sm" | "md" | "lg";
}

export default function SwiggyLogo({
  variant = "orange",
  size = "md",
}: BrandLogoProps) {
  const iconDim = size === "lg" ? "w-11 h-11" : size === "sm" ? "w-9 h-9" : "w-10 h-10";
  const titleSize = size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  const boxBg = variant === "white" ? "bg-white text-[#FF5200]" : "bg-[#FF5200] text-white";
  const wordColor = variant === "white" ? "text-white" : "text-[#02060C]";
  const subColor = variant === "white" ? "text-white/85" : "text-[#FF5200]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Original Squad Lock-In Pin + Lock Squircle Emblem */}
      <div
        className={`${iconDim} ${boxBg} rounded-[13px] flex items-center justify-center shadow-xs shrink-0`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className="w-6 h-6"
          aria-hidden="true"
        >
          {/* Dining Pin Silhouette */}
          <path
            d="M18 3C11.373 3 6 8.373 6 15c0 7.7 9.75 16.55 11.38 17.95a.95.95 0 0 0 1.24 0C20.25 31.55 30 22.7 30 15c0-6.627-5.373-12-12-12Z"
            fill="currentColor"
          />
          {/* Embedded Lock Shackle + Body Cutout */}
          <path
            d="M14.5 14v-1.6a3.5 3.5 0 1 1 7 0V14"
            stroke={variant === "white" ? "#FFFFFF" : "#FF5200"}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <rect
            x="12.5"
            y="14"
            width="11"
            height="7.8"
            rx="2.2"
            fill={variant === "white" ? "#FFFFFF" : "#FF5200"}
          />
          <circle
            cx="18"
            cy="17.8"
            r="1.35"
            fill={variant === "white" ? "#FF5200" : "#FFFFFF"}
          />
        </svg>
      </div>

      <div className="leading-none text-left">
        <div className={`${titleSize} font-extrabold tracking-tight ${wordColor}`}>
          Squad Lock-In
        </div>
        <div className={`text-[9.5px] font-bold tracking-wider uppercase mt-0.5 ${subColor}`}>
          Smart Dining · MCP
        </div>
      </div>
    </div>
  );
}
