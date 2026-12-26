"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Layers } from "lucide-react";

interface IndustrialImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
  overlay?: boolean;
  aspectRatioClass?: string;
  sizes?: string;
  priority?: boolean;
}

export function IndustrialImage({
  src,
  fallbackSrc = "/images/products/pipes.svg",
  alt = "Structural steel product",
  className,
  overlay = false,
  aspectRatioClass,
  loading = "lazy",
  decoding = "async",
  sizes = "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw",
  priority = false,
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

  const useNextImage =
    !failed &&
    imgSrc.startsWith("/images/") &&
    !imgSrc.toLowerCase().endsWith(".svg");

  return (
    <div
      className={cn(
        "relative w-full h-full overflow-hidden bg-mineral-deep select-none",
        aspectRatioClass
      )}
    >
      {!failed ? (
        useNextImage ? (
          <Image
            src={imgSrc}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority || loading === "eager"}
            onError={handleError}
            className={cn(
              "object-cover object-center transition-opacity duration-200",
              className
            )}
          />
        ) : (
          <img
            src={imgSrc}
            alt={alt}
            loading={loading}
            decoding={decoding}
            onError={handleError}
            className={cn(
              "w-full h-full object-cover object-center transition-opacity duration-200",
              className
            )}
            {...props}
          />
        )
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center bg-basalt text-mineral p-4 border border-basalt-700 text-center">
          <Layers className="w-7 h-7 text-oxide-light mb-2 stroke-[1.5]" />
          <span className="font-heading text-xs font-bold uppercase tracking-wider text-mineral-surface">
            {alt}
          </span>
          <span className="font-mono text-[10px] text-mineral/60 mt-1">
            Image unavailable
          </span>
        </div>
      )}

      {/* Optional subtle scrim only when explicitly requested for overlaid text legibility */}
      {overlay && (
        <div className="absolute inset-0 bg-basalt/35 pointer-events-none" />
      )}
    </div>
  );
}
