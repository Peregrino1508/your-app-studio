import { useEffect, useState } from "react";
import type { BannerEffect } from "@/hooks/useAppSettings";

interface BannerCarouselProps {
  banners: string[];
  intervalSeconds: number;
  effect: BannerEffect;
}

const BannerCarousel = ({ banners, intervalSeconds, effect }: BannerCarouselProps) => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const ms = Math.max(1, intervalSeconds) * 1000;
    const id = window.setInterval(() => {
      setCurrent((c) => (c + 1) % banners.length);
    }, ms);
    return () => window.clearInterval(id);
  }, [banners.length, intervalSeconds]);

  if (banners.length === 0) return null;

  return (
    <div className="w-full bg-background px-3 sm:px-4 lg:px-6 py-3">
      <div
        className="relative w-full overflow-hidden rounded-2xl bg-muted"
        style={{ aspectRatio: "2048 / 360", perspective: "1200px" }}
      >
        {banners.map((url, i) => {
          const isActive = i === current;
          const baseStyle: React.CSSProperties = {
            transitionProperty: "opacity, transform",
            transitionDuration: "900ms",
            transitionTimingFunction: "ease-in-out",
            backfaceVisibility: "hidden",
          };

          let style: React.CSSProperties = { ...baseStyle };

          switch (effect) {
            case "fade":
              style.opacity = isActive ? 1 : 0;
              break;
            case "slide": {
              // horizontal slide (carousel-like)
              const offset = isActive ? "0%" : i < current ? "-100%" : "100%";
              style.transform = `translateX(${offset})`;
              style.opacity = 1;
              break;
            }
            case "zoom":
              style.opacity = isActive ? 1 : 0;
              style.transform = isActive ? "scale(1)" : "scale(1.15)";
              break;
            case "kenburns":
              style.opacity = isActive ? 1 : 0;
              style.transform = isActive ? "scale(1.08) translateX(-1.5%)" : "scale(1) translateX(0)";
              style.transitionDuration = `${Math.max(intervalSeconds, 2) * 1000}ms`;
              break;
            case "flip":
              style.opacity = isActive ? 1 : 0;
              style.transform = isActive ? "rotateY(0deg)" : "rotateY(90deg)";
              style.transformStyle = "preserve-3d";
              break;
          }

          return (
            <img
              key={`${url}-${i}`}
              src={url}
              alt={`Banner ${i + 1}`}
              loading={i === 0 ? "eager" : "lazy"}
              className="absolute inset-0 w-full h-full object-cover block"
              style={style}
            />
          );
        })}

        {banners.length > 1 && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
            {banners.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrent(i)}
                aria-label={`Ir para o banner ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === current ? "w-6 bg-white" : "w-1.5 bg-white/60 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default BannerCarousel;
