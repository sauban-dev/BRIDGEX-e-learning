import { useEffect } from "react";

export default function LegacyScript({ src }) {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => {
      document.dispatchEvent(new Event("DOMContentLoaded"));
    };
    document.body.appendChild(script);
    return () => {
      script.remove();
    };
  }, [src]);
  return null;
}
