import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./EditorialImage.module.css";

export interface EditorialImageProps {
  src: string; alt: string; aspectRatio?: string; priority?: boolean;
  objectPosition?: CSSProperties["objectPosition"]; className?: string; sizes?: string;
}

export function EditorialImage({ src, alt, aspectRatio = "16 / 9", priority = false, objectPosition = "center", className = "", sizes = "(max-width: 768px) 100vw, 50vw" }: EditorialImageProps) {
  return (
    <figure className={styles.frame + " " + className} style={{ aspectRatio }}>
      <Image className={styles.image} src={src} alt={alt} fill priority={priority}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}
        sizes={sizes} style={{ objectPosition }} />
    </figure>
  );
}