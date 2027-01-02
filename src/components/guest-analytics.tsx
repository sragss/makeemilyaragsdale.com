"use client";

import { Analytics, type BeforeSend } from "@vercel/analytics/next";
import { track } from "@vercel/analytics";
import { useEffect } from "react";

const clean: BeforeSend = (event) => {
  const url = new URL(event.url, window.location.origin);
  if (!/^\/(?:updates|faq|travel|schedule|explore|rsvp|dress-code)?$/.test(url.pathname)) return null;
  return { ...event, url: url.origin + url.pathname };
};

export function GuestAnalytics() {
  useEffect(() => {
    function click(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link) return;
      const action = link.pathname === "/go/site/whatsapp" ? "WhatsApp invite"
        : link.hostname === "wa.me" || link.protocol === "tel:" ? "Contact driver"
        : link.hostname === "www.pinterest.com" ? "Attire board"
        : link.hash === "#travel" ? "Share travel plans" : null;
      if (action) track(action);
    }
    document.addEventListener("click", click, true);
    return () => document.removeEventListener("click", click, true);
  }, []);
  return <Analytics beforeSend={clean} />;
}
