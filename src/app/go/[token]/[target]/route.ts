import { after } from "next/server";
import { getDb } from "@/db";
import { weekendClicks } from "@/db/schema";
import { destination, validToken } from "@/lib/weekend-links";
import { requestInfo } from "@/lib/link-request";

export async function GET(request: Request, context: { params: Promise<{ token: string; target: string }> }) {
  const { token, target } = await context.params;
  const publicLink = token === "site" && target === "whatsapp";
  const url = destination(target, process.env.WEDDING_WHATSAPP_URL);
  if (!url || (!publicLink && !validToken(token))) return new Response(null, { status: 404 });

  if (request.method === "GET") {
    const info = requestInfo(request.headers);
    after(async () => {
      try {
        await getDb().insert(weekendClicks).values({
          token: publicLink ? null : token, target, ...info,
        });
      } catch (error) {
        // The foreign key rejects unissued tokens. Never log guest data.
        if ((error as { cause?: { code?: string } }).cause?.code !== "23503")
          console.warn("Weekend link event was not recorded");
      }
    });
  }
  return new Response(null, { status: 302, headers: {
    Location: url, "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow",
  } });
}
