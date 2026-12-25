"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Layers } from "lucide-react";

interface IndustrialImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  overlay?: boolean;
  aspectRatioClass?: string;
}

export function IndustrialImage({
  src,
  fallbackSrc = "/images/products/pipes.svg",
  alt = "SteelCore Industrial Systems",
  className,
  overlay = false,
  aspectRatioClass,
  ...props
}: IndustrialImageProps) {
  const [imgSrc, setImgSrc] = useState<string>(src || fallbackSrc);
  const [failed, setFailed] = useState<boolean>(false);

  useEffect(() => {
    setImgSrc(src || fallbackSrc);
    setFailed(false);
  }, [src, fallbackSrc]);

  const handleError = () => {
    if (imgSrc !== fallbackSrc) {
      setImgSrc(fallbackSrc);
    } else {
      setFailed(true);
    }
  };

  return (
    <div
      className={cn(
        "relative w-full h-full overflow-hidden bg-steel-navy select-none",
        aspectRatioClass
      )}
    >
      {!failed ? (
        <img
          src={imgSrc}
          alt={alt}
          onError={handleError}
          className={cn(
            "w-full h-full object-cover object-center transition-transform duration-300",
            className
          )}
          {...props}
        />
      ) : (
        /* Ultimate fallback if both external and local fallback fail */
        <div className="w-full h-full flex flex-col items-center justify-center bg-steel-navy-dark text-slate-300 p-4 border border-steel-graphite text-center">
          <Layers className="w-8 h-8 text-steel-yellow mb-2 opacity-80" />
          <span className="text-xs font-bold uppercase tracking-wider text-white">
            {alt}
          </span>
          <span className="text-[10px] text-slate-400 mt-1">
            Central Steel Depot • Logistics Hub
          </span>
        </div>
      )}

      {/* Optional Dark Industrial Gradient Overlay */}
      {overlay && (
        <div className="absolute inset-0 bg-gradient-to-t from-steel-navy/90 via-steel-navy/30 to-transparent pointer-events-none" />
      )}
    </div>
  );
}

