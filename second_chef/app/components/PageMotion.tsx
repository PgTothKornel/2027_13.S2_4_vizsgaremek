"use client";

import { useEffect, useRef } from "react";
import { useChef } from "./SecondChefProvider";

// App views only: a thin reading-progress line and the paper grain. The landing page has its own scroll engine.
export default function PageMotion() {
  const { route } = useChef();
  const progressBar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        }),
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar.current)
        progressBar.current.style.width = route === "home" ? "0" : `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    };
    let frame = 0;
    const scheduleScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          onScroll();
        });
    };
    window.addEventListener("scroll", scheduleScroll, { passive: true });
    onScroll();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleScroll);
    };
  }, [route]);
  return (
    <>
      <div
        ref={progressBar}
        className="scroll-progress fixed left-0 top-0 h-[3px] bg-sand z-1002 w-0"
        aria-hidden="true"
      />
      <div
        className="noise fixed inset-0 z-1000 pointer-events-none opacity-[.055] [background-image:url(/assets/noise.svg)]"
        aria-hidden="true"
      />
    </>
  );
}
