import { useLayoutEffect } from "react";

const loadedStyles = new Set();

function cleanupStalePageStyles(activeHref) {
  document.head.querySelectorAll('link[data-page-styles="true"]').forEach((node) => {
    if (node.dataset.href !== activeHref) {
      node.remove();
    }
  });
}

export default function PageStyles({ href }) {
  useLayoutEffect(() => {
    if (!href) return undefined;
    document.documentElement.dataset.activePageStyle = href;

    const existing = Array.from(
      document.head.querySelectorAll('link[data-page-styles="true"]')
    ).find((node) => node.dataset.href === href);

    if (existing && (loadedStyles.has(href) || Boolean(existing.sheet))) {
      loadedStyles.add(href);
      document.documentElement.classList.remove("bx-css-loading");
      cleanupStalePageStyles(href);
      return () => {
        setTimeout(() => {
          if (document.documentElement.dataset.activePageStyle !== href) return;
          document.documentElement.dataset.activePageStyle = "";
          existing.remove();
        }, 80);
      };
    }

    document.documentElement.classList.add("bx-css-loading");

    const link = existing || document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.dataset.pageStyles = "true";
    link.dataset.href = href;

    let settled = false;
    const finishLoad = () => {
      if (settled) return;
      settled = true;
      loadedStyles.add(href);
      if (document.documentElement.dataset.activePageStyle === href) {
        document.documentElement.classList.remove("bx-css-loading");
        cleanupStalePageStyles(href);
      }
    };

    const fallbackTimer = setTimeout(finishLoad, 1500);
    link.addEventListener("load", finishLoad, { once: true });
    link.addEventListener("error", finishLoad, { once: true });

    if (!existing) {
      document.head.appendChild(link);
    }
    if (link.sheet) {
      finishLoad();
    }

    return () => {
      clearTimeout(fallbackTimer);
      setTimeout(() => {
        if (document.documentElement.dataset.activePageStyle === href) {
          document.documentElement.dataset.activePageStyle = "";
          document.documentElement.classList.remove("bx-css-loading");
          link.remove();
        }
      }, 80);
    };
  }, [href]);

  return null;
}
