import { useEffect } from "react";

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve(script);
    script.onerror = reject;
    document.body.appendChild(script);
  });
}

export default function LegacyScript({ src }) {
  useEffect(() => {
    let active = true;
    let mainScript = null;

    async function init() {
      if (!window.BX) {
        await loadScript("/legacy/bx-api.js");
      }
      if (!active) return;
      mainScript = await loadScript(src);
      if (active) {
        document.dispatchEvent(new Event("DOMContentLoaded"));
      }
    }

    init().catch((err) => console.error("Failed to load script:", src, err));

    return () => {
      active = false;
      if (mainScript) {
        mainScript.remove();
      }
    };
  }, [src]);

  return null;
}
