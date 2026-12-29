"use client";

import { useEffect, useRef } from "react";

// Original vector choreography from the December 2 Poncho animation project.
export function Poncho({ walking = false }: { walking?: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const slot = host.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let version = 0;
    let timer: number | undefined;
    function reset() {
      version++;
      window.clearTimeout(timer);
      slot.replaceChildren();
    }
    async function start() {
      reset();
      if (preference.matches) return;
      const current = version;
      const [{ definePonchoMotion }, { poses }] = await Promise.all([
        import("./component.mjs"),
        import("./poses.mjs"),
      ]);
      if (version !== current) return;
      definePonchoMotion(poses);
      const mule = document.createElement("poncho-motion") as HTMLElement & {
        walk(): void;
        nod(): void;
        stop(): void;
      };
      mule.style.width = "100%";
      slot.append(mule);
      if (walking) {
        mule.walk();
        return;
      }
      mule.nod();
      timer = window.setTimeout(() => mule.stop(), 3200);
    }
    const play = () => {
      void start().catch(reset);
    };
    play();
    preference.addEventListener("change", play);
    return () => {
      reset();
      preference.removeEventListener("change", play);
    };
  }, [walking]);
  return (
    <span
      aria-hidden="true"
      ref={host}
      className="block aspect-square w-full bg-contain bg-center bg-no-repeat empty:bg-[url('/images/Poncho.svg')]"
    />
  );
}
