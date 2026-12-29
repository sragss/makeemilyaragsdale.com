import Image from "next/image";
import Link from "next/link";
import { SAndELogo } from "@/components/logos";
import { Poncho } from "@/components/poncho";

export const metadata = { title: "Page not found · Emily & Sam" };

export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center bg-garden-moss px-4 py-8 text-center text-[#3f3e19]">
      <Image
        src="/images/Home.png"
        fill
        sizes="100vw"
        alt=""
        preload
        className="-z-10 object-cover"
      />
      <div className="stamp-edge w-full max-w-xl bg-garden-cream p-5 sm:p-7">
        <div className="border border-garden-moss/45 px-4 py-8 sm:py-10">
          <SAndELogo className="mx-auto h-14 w-auto text-[#888834]" />
          <div
            aria-hidden="true"
            className="my-5 flex items-center justify-center gap-1 font-edict text-[clamp(5rem,18vw,8rem)] leading-none"
          >
            4
            <span className="w-[clamp(4.5rem,17vw,7.5rem)]">
              <Poncho />
            </span>
            4
          </div>
          <h1 className="font-edict text-3xl italic leading-tight sm:text-4xl">
            <span className="sr-only">404 · Page not found. </span>
            Lost in the garden?
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-balance font-serif text-lg leading-snug">
            Poncho couldn’t find this page, but he knows the way back to the
            party.
          </p>
          <div className="mt-7 flex flex-col items-center gap-4 font-edict">
            <Link
              href="/updates"
              className="bg-garden-moss px-5 py-3 text-xs uppercase tracking-[0.17em] text-garden-cream transition-colors hover:bg-[#3f3e19] hover:text-[#e2d649] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-garden-moss"
            >
              Weekend guide
            </Link>
            <Link
              href="/"
              className="px-3 py-2 text-base italic underline-offset-4 hover:underline"
            >
              Back home
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
