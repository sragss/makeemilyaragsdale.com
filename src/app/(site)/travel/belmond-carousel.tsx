"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollPanelImage } from "@/components/scroll-stage";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const SLIDES = [
  "/images/Belmond 1 upscale.jpg",
  "/images/Belmond 2 upscale.jpg",
  "/images/Belmond 3 Upscale.jpg",
  "/images/Belmond 4.png",
  "/images/Belmond 5 Upscale.jpg",
  "/images/belmond-6-upscale.png",
];

const AUTO_MS = 8000;

export function BelmondCarousel() {
  const [index, setIndex] = useState(0);
  const carousel = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);
  const reduceMotion = useReducedMotion();
  const touchStartX = useRef<number | null>(null);

  const go = (next: number) => {
    setIndex(((next % SLIDES.length) + SLIDES.length) % SLIDES.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    const threshold = 50;
    if (delta < -threshold) go(index + 1);
    else if (delta > threshold) go(index - 1);
    touchStartX.current = null;
  };

  useEffect(() => {
    const element = carousel.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.intersectionRatio >= 0.25);
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || reduceMotion) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [index, inView, reduceMotion]);

  return (
    <section
      ref={carousel}
      className="relative h-full w-full overflow-hidden bg-[#1c1109]"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="relative h-full w-full">
        <AnimatePresence initial={false} mode="sync">
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.9, ease: "easeInOut" }}
            className="absolute inset-0"
          >
            <ScrollPanelImage
              src={SLIDES[index]}
              alt={`Belmond Casa de Sierra Nevada — view ${index + 1}`}
              fill
              sizes="100vw"
              className={`object-cover ${
                index === 0
                  ? "object-[10%_50%] md:object-center"
                  : index === 4
                  ? "object-[70%_50%] md:object-center"
                  : ""
              }`}
            />
            <div className="absolute inset-0 bg-black/25" />
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-0 flex items-center justify-center px-6">
          <a
            href="https://reservation.belmond.com/select-room?productCode=CSN&specialCodeType=groupCode&specialCodeValue=5686768&startDate=2027-02-25&endDate=2027-02-28&"
            target="_blank"
            rel="noopener noreferrer"
            className="font-inter inline-block border border-[#f5e9c8]/85 bg-black/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.28em] text-[#f5e9c8] backdrop-blur-sm transition-colors hover:bg-[#f5e9c8] hover:text-[#493932]"
          >
            Booking Link
          </a>
        </div>

        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Previous slide"
          className="absolute left-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5e9c8]/60 bg-black/30 text-[#f5e9c8] backdrop-blur-sm transition-all hover:scale-105 hover:border-[#f5e9c8] hover:bg-black/45 md:flex sm:left-8 sm:h-14 sm:w-14"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Next slide"
          className="absolute right-4 top-1/2 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-[#f5e9c8]/60 bg-black/30 text-[#f5e9c8] backdrop-blur-sm transition-all hover:scale-105 hover:border-[#f5e9c8] hover:bg-black/45 md:flex sm:right-8 sm:h-14 sm:w-14"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>

        <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-2 px-6">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-[3px] w-10 transition-colors sm:w-14 ${
                i === index ? "bg-[#f5e9c8]" : "bg-[#f5e9c8]/30"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
