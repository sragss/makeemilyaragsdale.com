"use client";

import { useEffect, useRef } from "react";

type Mule = HTMLElement & { walk(): void; nod(): void; stop(): void };

// Original vector choreography from the December 2 Poncho animation project.
export function Poncho({ walking = false }: { walking?: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const player = useRef<Mule | null>(null);
  const moving = useRef(walking);
  useEffect(() => {
    moving.current = walking;
    if (walking) player.current?.walk();
    else player.current?.stop();
  }, [walking]);

  useEffect(() => {
    const slot = host.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let version = 0;
    let timer: number | undefined;
    function reset() {
      version++;
      window.clearTimeout(timer);
      player.current = null;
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
      const mule = document.createElement("poncho-motion") as Mule;
      player.current = mule;
      mule.style.width = "100%";
      slot.append(mule);
      if (moving.current) {
        mule.walk();
        return;
      }
      mule.nod();
      timer = window.setTimeout(() => {
        if (!moving.current) mule.stop();
      }, 3200);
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
  }, []);
  return (
    <span
      aria-hidden="true"
      ref={host}
      className="block aspect-square w-full bg-contain bg-center bg-no-repeat empty:bg-[url('/images/Poncho.svg')]"
    />
  );
}
