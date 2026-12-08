import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** The main image on the first screen: loads first, never lazily. */
  priority?: boolean;
};

/** Image with a shimmer while loading and a soft fade-in once it arrives. */
export function FadeImage({ priority, className, onLoad, onError, loading, decoding, src, ...rest }: Props) {
  const ref = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = ref.current;
    setLoaded(Boolean(el?.complete && el.naturalWidth > 0));
  }, [src]);

  return (
    <img
      ref={ref}
      src={src}
      loading={priority ? "eager" : (loading ?? "lazy")}
      decoding={decoding ?? "async"}
      {...(priority ? { fetchPriority: "high" as const } : {})}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        setLoaded(true);
        onError?.(e);
      }}
      className={cn(loaded ? "img-reveal" : "img-shimmer", className)}
      {...rest}
    />
  );
}
