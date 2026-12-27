import { useState, useEffect } from "react";

export interface ResponsiveState {
   /** Legacy tablet+ breakpoint (>= 640px) preserved for backwards compatibility. */
   isDesktop: boolean;
   /** True desktop shell breakpoint (>= 1024px): unified top bar + left navigation rail. */
   isDesktopShell: boolean;
   /** Wide desktop breakpoint (>= 1280px): 3-column workspace with collapsible right inspector. */
   isWideDesktop: boolean;
   isSmall: boolean;
   isSuperTiny: boolean;
}

const getSnapshot = (): ResponsiveState => {
   if (typeof window === "undefined") {
      return {
         isDesktop: false,
         isDesktopShell: false,
         isWideDesktop: false,
         isSmall: false,
         isSuperTiny: false,
      };
   }
   const w = window.innerWidth;
   const h = window.innerHeight;
   const isShortMobile = w < 640 && h <= 640;
   return {
      isDesktop: w >= 640,
      isDesktopShell: w >= 1024,
      isWideDesktop: w >= 1280,
      isSmall: w <= 375 && h <= 667,
      isSuperTiny: (w <= 360 && h <= 667) || isShortMobile,
   };
};

const areEqual = (a: ResponsiveState, b: ResponsiveState) =>
   a.isDesktop === b.isDesktop &&
   a.isDesktopShell === b.isDesktopShell &&
   a.isWideDesktop === b.isWideDesktop &&
   a.isSmall === b.isSmall &&
   a.isSuperTiny === b.isSuperTiny;

/**
 * Responsive breakpoint hook using media-query listeners + throttled resize check
 * so components only re-render when crossing a breakpoint boundary.
 */
export const useIsResponsive = (): ResponsiveState => {
   const [state, setState] = useState<ResponsiveState>(getSnapshot);

   useEffect(() => {
      const update = () => {
         const next = getSnapshot();
         setState((prev) => (areEqual(prev, next) ? prev : next));
      };

      const queries = [
         window.matchMedia("(min-width: 640px)"),
         window.matchMedia("(min-width: 1024px)"),
         window.matchMedia("(min-width: 1280px)"),
         window.matchMedia("(max-width: 375px) and (max-height: 667px)"),
         window.matchMedia("(max-width: 360px) and (max-height: 667px)"),
         window.matchMedia("(max-width: 639px) and (max-height: 640px)"),
      ];

      queries.forEach((mq) => mq.addEventListener?.("change", update));
      window.addEventListener("resize", update);

      return () => {
         queries.forEach((mq) => mq.removeEventListener?.("change", update));
         window.removeEventListener("resize", update);
      };
   }, []);

   return state;
};
