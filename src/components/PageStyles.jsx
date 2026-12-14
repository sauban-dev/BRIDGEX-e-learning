import { useLayoutEffect } from "react";

export default function PageStyles({ href }) {
  useLayoutEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.pageStyles = "true";
    document.head.appendChild(link);

    return () => {
      link.remove();
    };
  }, [href]);

  return null;
}
