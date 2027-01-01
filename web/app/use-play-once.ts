import { useEffect, useRef } from "react";

export function usePlayOnce(selector: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current!;
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        target.setAttribute("data-playing", "");
        observer.unobserve(target);
      }
    });
    root.querySelectorAll(selector).forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, [selector]);
  return ref;
}
