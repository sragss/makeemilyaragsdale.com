/** Prepare local drafts only. Input is the BCC tab as JSON rows of [email, household]. */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { z } from "zod";
import { WeekendEmail, subject } from "../src/components/weekend-email";

async function prepare() {
  const rows = z.array(z.tuple([z.email(), z.string().min(1)])).min(1)
    .parse(JSON.parse(readFileSync(0, "utf8")));
  const emails=rows.map(([email])=>email.toLowerCase());
  if(new Set(emails).size!==rows.length) throw new Error("Duplicate emails");
  const sql=neon(process.env.DATABASE_URL!);
  const records = await sql`
    insert into weekend_recipients (email, household)
    select * from unnest(${emails}::text[], ${rows.map(r=>r[1])}::text[])
    on conflict (email) do update set household=excluded.household
    where weekend_recipients.household=excluded.household
    returning email,token
  `;
  if(records.length!==rows.length) throw new Error("Check changed household assignments");
  const drafts=records.map(({email,token})=>{
    const html=renderToStaticMarkup(<WeekendEmail token={token}/>).replace(/<link [^>]*>/g,"");
    if(html.split("/go/"+token+"/").length!==9) throw new Error("Incomplete link set");
    return {to:email,subject,html};
  });
  writeFileSync("exports/weekend-personalized.json", JSON.stringify(drafts), {mode:0o600});
  console.log("Prepared",drafts.length,"unsent messages");
}
prepare().catch(()=>{console.error("Could not prepare weekend drafts. Check the mailing list and database.");process.exitCode=1});
