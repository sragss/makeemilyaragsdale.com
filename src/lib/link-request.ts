import { isIP } from "node:net";

export function requestInfo(headers: Headers) {
  const ip = headers.get("x-vercel-forwarded-for")?.trim() ?? "";
  const agent = headers.get("user-agent")?.slice(0, 512) ?? "";
  const city = headers.get("x-vercel-ip-city") ?? "";
  let location = city;
  try { location = decodeURIComponent(city); } catch { /* Keep the encoded city. */ }
  return {
    ip: isIP(ip) ? ip : null,
    agent,
    location: [location, headers.get("x-vercel-ip-country-region"), headers.get("x-vercel-ip-country")]
      .filter(Boolean).join(", ").slice(0, 160),
    automated: !agent || /bot|crawler|spider|preview|scanner|proofpoint|mimecast|facebookexternalhit|whatsapp|safelinks|barracuda|curl\/|headless/i.test(agent)
      || /prefetch|prerender/i.test([headers.get("purpose"), headers.get("sec-purpose")].join(" ")),
  };
}
