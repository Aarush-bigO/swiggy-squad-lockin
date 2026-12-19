import React from "react";

interface SwiggyLogoProps {
  variant?: "orange" | "white";
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
}

export default function SwiggyLogo({
  variant = "orange",
  size = "md",
  showWordmark = true,
}: SwiggyLogoProps) {
  const iconBox =
    size === "lg" ? "w-11 h-11 rounded-2xl" : size === "sm" ? "w-8 h-8 rounded-xl" : "w-10 h-10 rounded-xl";
  const textClass =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";

  const bg = variant === "white" ? "bg-white text-[#FF5200]" : "bg-[#FF5200] text-white";
  const wordColor = variant === "white" ? "text-white" : "text-[#FF5200]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`${iconBox} ${bg} flex items-center justify-center shadow-xs shrink-0`}>
        <svg viewBox="0 0 36 44" className="w-5 h-6 fill-current" aria-hidden="true">
          <path d="M18 1C9.16 1 2 8.16 2 17c0 10.7 13.7 23.9 15.2 25.3a1.2 1.2 0 0 0 1.6 0C20.3 40.9 34 27.7 34 17 34 8.16 26.84 1 18 1zm0 23.8c-4.1 0-7.2-2.2-7.4-5.4h4.1c.2 1.3 1.4 2.2 3.3 2.2 1.9 0 3.1-.8 3.1-2 0-1.1-.8-1.7-3.7-2.3-4.1-.8-6.4-2.2-6.4-5.4 0-3.2 2.8-5.4 7-5.4 4.1 0 6.8 2.1 7 5.2h-4c-.2-1.2-1.3-2-3-2-1.7 0-2.8.7-2.8 1.8 0 1.1.9 1.6 3.8 2.2 4.1.8 6.4 2.2 6.4 5.5 0 3.4-3 5.6-7.4 5.6z" />
        </svg>
      </div>
      {showWordmark && (
        <span className={`${textClass} font-extrabold tracking-tight ${wordColor}`}>
          Swiggy
        </span>
      )}
    </div>
  );
}
