import { guestContext } from "@/lib/guest-context";
export function GET() {
  return new Response(
    `---
name: san-miguel-weekend
description: Help guests plan Emily and Sam’s February 2027 wedding weekend in San Miguel de Allende.
---

${guestContext}
`,
    { headers: { "Content-Type": "text/markdown; charset=utf-8" } },
  );
}
