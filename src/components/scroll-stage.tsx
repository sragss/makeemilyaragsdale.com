"use client";

import {
  Children,
  createContext,
  useContext,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import Image, { type ImageProps } from "next/image";
import { useLenis } from "lenis/react";
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

export type ScrollStageControls = {
  frames: number;
  scrollToProgress: (progress: number, immediate?: boolean) => void;
};

function easeOutCubic(progress: number) {
  return 1 - Math.pow(1 - progress, 3);
}

export function ScrollStage({
  frames,
  children,
  className,
  mobile,
  mobileClassName,
  desktopClassName,
  viewportClassName,
  style,
}: {
  frames: number;
  children: (
    progress: MotionValue<number>,
    controls: ScrollStageControls
  ) => ReactNode;
  className?: string;
  mobile?: ReactNode;
  mobileClassName?: string;
  desktopClassName?: string;
  viewportClassName?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const hasMobileFallback = mobile !== undefined;

  const [metrics, setMetrics] = useState({ range: 0, top: 0 });

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const measure = () => {
      setMetrics({
        range: Math.max(0, section.offsetHeight - window.innerHeight),
        top: section.getBoundingClientRect().top + window.scrollY,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [frames]);

  const scrollToProgress = useCallback(
    (progress: number, immediate = false) => {
      const clampedProgress = Math.min(1, Math.max(0, progress));
      const targetScroll = metrics.top + metrics.range * clampedProgress;
      if (immediate) scrollYProgress.set(clampedProgress);

      if (lenis) {
        lenis.scrollTo(targetScroll, {
          duration: immediate ? 0 : 0.82,
          easing: easeOutCubic,
          force: true,
          immediate,
        });
      } else {
        window.scrollTo({
          top: targetScroll,
          behavior: immediate ? "instant" : "smooth",
        });
      }
    },
    [lenis, metrics, scrollYProgress]
  );
  const controls = useMemo(
    () => ({ frames, scrollToProgress }),
    [frames, scrollToProgress]
  );

  return (
    <div className={className}>
      {hasMobileFallback && (
        <div className={cn("md:hidden motion-reduce:md:block", mobileClassName)}>{mobile}</div>
      )}

      <section
        ref={ref}
        className={cn(
          "relative",
          hasMobileFallback && "hidden md:block motion-reduce:md:hidden",
          desktopClassName
        )}
        style={{ height: `${Math.max(1, frames) * 100}vh`, ...style }}
      >
        <div
          className={cn("sticky top-0 h-screen overflow-hidden", viewportClassName)}
        >
          {children(scrollYProgress, controls)}
        </div>
      </section>
    </div>
  );
}

export function ScrollStackPanels({
  children,
  className,
  viewportClassName,
}: {
  children: ReactNode;
  className?: string;
  viewportClassName?: string;
}) {
  const panels = Children.toArray(children);

  return (
    <ScrollStage
      frames={panels.length}
      className={className}
      viewportClassName={viewportClassName}
      mobile={
        <div data-mobile-snap>
          {panels.map((panel, index) => (
            <div
              key={index}
              className="h-svh w-full snap-start snap-always overflow-hidden"
            >
              {panel}
            </div>
          ))}
        </div>
      }
    >
      {(progress, controls) => (
        <div className="relative h-full w-full">
          {panels.map((panel, index) => (
            <SlidingPanel
              key={index}
              index={index}
              total={panels.length}
              progress={progress}
              scrollToProgress={controls.scrollToProgress}
            >
              {panel}
            </SlidingPanel>
          ))}
        </div>
      )}
    </ScrollStage>
  );
}

const PanelNearViewport = createContext(true);

export function ScrollPanelImage({ alt, ...props }: ImageProps) {
  return useContext(PanelNearViewport) ? <Image alt={alt} {...props} /> : null;
}

function SlidingPanel({
  index,
  total,
  progress,
  scrollToProgress,
  children,
}: {
  index: number;
  total: number;
  progress: MotionValue<number>;
  scrollToProgress: ScrollStageControls["scrollToProgress"];
  children: ReactNode;
}) {
  const transitions = Math.max(1, total - 1);
  const start = index === 0 ? 0 : (index - 1) / transitions;
  const end = index === 0 ? 1 : index / transitions;
  const settled = index / transitions;
  const loadAt = Math.max(0, start - 0.5 / transitions);
  const [hasApproached, setHasApproached] = useState(loadAt === 0);
  useMotionValueEvent(progress, "change", (value) => {
    if (!hasApproached && value >= loadAt) setHasApproached(true);
  });
  const y = useTransform(progress, [start, end], [
    index === 0 ? "0%" : "100%",
    "0%",
  ]);

  return (
    <motion.section
      className="absolute inset-0"
      style={{ y, zIndex: index, willChange: "transform" }}
      onFocusCapture={(event) => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        if (event.target.matches(":focus-visible") && Math.abs(progress.get() - settled) > 0.001) {
          scrollToProgress(settled, true);
        }
      }}
    >
      <PanelNearViewport.Provider value={hasApproached}>
        {children}
      </PanelNearViewport.Provider>
    </motion.section>
  );
}
