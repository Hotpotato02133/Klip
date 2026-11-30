"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  delayMs?: number;
}

export function Reveal({
  children,
  delayMs = 0,
  className,
  ...props
}: RevealProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      typeof element.animate !== "function"
    ) {
      return;
    }

    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.95) {
      return;
    }

    element.style.opacity = "0";
    element.style.transform = "translate3d(0, 18px, 0)";

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        observer.disconnect();
        const anim = element.animate(
          [
            { opacity: 0, transform: "translate3d(0, 18px, 0)" },
            { opacity: 1, transform: "translate3d(0, 0, 0)" },
          ],
          {
            duration: 650,
            delay: delayMs,
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
            fill: "forwards",
          }
        );
        anim.onfinish = () => {
          element.style.opacity = "";
          element.style.transform = "";
          anim.cancel();
        };
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" }
    );

    observer.observe(element);
    return () => {
      observer.disconnect();
      element.style.opacity = "";
      element.style.transform = "";
    };
  }, [delayMs]);

  return (
    <div ref={ref} className={cn(className)} {...props}>
      {children}
    </div>
  );
}
