import { useState } from "react";
import { GlobeIcon } from "./Icons";

/** Flag image with graceful fallbacks (emoji → globe) for territories without an SVG. */
export default function Flag({ src, emoji, alt, className = "", eager = false }) {
  const [failedSrc, setFailedSrc] = useState(null);

  if (src && failedSrc !== src) {
    return (
      <img
        className={`flag ${className}`}
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div
      className={`flag flag--placeholder ${className}`}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      {emoji ? <span className="flag__emoji">{emoji}</span> : <GlobeIcon size={40} />}
    </div>
  );
}
