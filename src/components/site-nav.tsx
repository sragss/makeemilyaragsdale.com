"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { SamAndEmilyLogo } from "@/components/logos";

interface Tab {
  href: string;
  label: string;
  /** Leaves the site, so it opens in a new tab and never reads as active. */
  external?: boolean;
}

const TABS: Tab[] = [
  { href: "/updates", label: "Updates" },
  { href: "/schedule", label: "Schedule" },
  { href: "/travel", label: "Travel & Stay" },
  { href: "/dress-code", label: "Attire" },
  { href: "/explore", label: "Explore" },
  { href: "/faq", label: "Poncho" },
  {
    href: "https://www.zola.com/registry/emilyandsamuelfebruary27",
    label: "Registry",
    external: true,
  },
  { href: "/rsvp", label: "RSVP" },
];

function isActive(pathname: string, tab: Tab) {
  if (tab.external) return false;
  if (tab.href === "/") return pathname === "/";
  return pathname === tab.href || pathname.startsWith(`${tab.href}/`);
}

export function SiteNav() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;

    const desktop = window.matchMedia("(min-width: 840px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileMenuOpen(false);
    };
    const originalOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
        menuButton.current?.focus();
      }
      if (event.key !== "Tab") return;
      const first = menuButton.current;
      const last = menuPanel.current?.querySelector<HTMLAnchorElement>("li:last-child a");
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", closeOnDesktop);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      className="sticky top-0 z-50 border-b border-garden-moss/20 bg-[#888834] shadow-[0_1px_18px_rgba(28,17,9,0.08)]"
    >
      <div className="flex h-10 w-full items-stretch gap-6 pl-3 pr-2 sm:pl-4 sm:pr-3">

        <Link
          href="/"
          aria-label="Sam & Emily — Home"
          className="flex w-28 shrink-0 items-center"
        >
          <SamAndEmilyLogo className="h-8 w-auto text-garden-cream md:h-7" />
        </Link>

        <nav className="relative hidden flex-1 justify-end overflow-x-auto scrollbar-none min-[840px]:flex">
          <ul className="flex h-full items-stretch whitespace-nowrap">
            {TABS.map((tab) => {
              const active = isActive(pathname, tab);
              const className = `group relative flex items-center px-3 font-edict text-[12px] font-medium uppercase tracking-[0.16em] transition-colors ${
                active
                  ? "text-garden-cream"
                  : "text-garden-cream/75 hover:text-garden-cream"
              }`;
              const inner = (
                <>
                  <span className="relative">{tab.label}</span>
                  {active && (
                    <motion.span
                      layoutId="site-nav-indicator"
                      className="absolute inset-x-2 bottom-0 h-px bg-garden-green shadow-[0_0_10px_rgba(170,181,55,0.85)]"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                    />
                  )}
                </>
              );
              return (
                <li key={tab.href} className="relative flex">
                  {tab.external ? (
                    <a
                      href={tab.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={className}
                    >
                      {inner}
                    </a>
                  ) : (
                    <Link href={tab.href} className={className} aria-current={active ? "page" : undefined} prefetch={tab.href === "/faq" ? false : undefined}>
                      {inner}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>

        <button
          ref={menuButton}
          type="button"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-controls="mobile-site-nav"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
          className="ml-auto inline-flex h-12 w-12 items-center justify-center text-garden-cream transition-colors hover:text-garden-cream/80 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-garden-green min-[840px]:hidden"
        >
          {mobileMenuOpen ? (
            <X aria-hidden className="h-5 w-5" strokeWidth={1.7} />
          ) : (
            <Menu aria-hidden className="h-5 w-5" strokeWidth={1.7} />
          )}
        </button>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-site-nav"
            ref={menuPanel}
            className="fixed inset-x-0 bottom-0 top-10 z-40 overflow-y-auto border-t border-garden-cream/15 bg-[#888834] shadow-[0_30px_80px_rgba(28,17,9,0.18)] min-[840px]:hidden"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex min-h-full max-w-6xl flex-col justify-center px-5 py-9"
            >
              <ul className="border-y border-garden-cream/20">
                {TABS.map((tab) => {
                  const active = isActive(pathname, tab);
                  const className = `group relative flex min-h-14 items-center py-4 font-edict text-[13px] font-medium uppercase tracking-[0.24em] transition-colors ${
                    active
                      ? "text-garden-cream"
                      : "text-garden-cream/75 hover:text-garden-cream"
                  }`;

                  return (
                    <li
                      key={tab.href}
                      className="border-b border-garden-cream/15 last:border-b-0"
                    >
                      {tab.external ? (
                        <a
                          href={tab.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileMenuOpen(false)}
                          className={className}
                        >
                          <span>{tab.label}</span>
                        </a>
                      ) : (
                        <Link
                          href={tab.href}
                          aria-current={active ? "page" : undefined}
                          prefetch={tab.href === "/faq" ? false : undefined}
                          onClick={() => setMobileMenuOpen(false)}
                          className={className}
                        >
                          <span>{tab.label}</span>
                        </Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
