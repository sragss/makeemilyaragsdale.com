"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { CopyButton } from "../copy-button";
import { DeleteSubmissionButton } from "./delete-button";
import type { reviewAddresses } from "./review";

type Rows = ReturnType<typeof reviewAddresses>;

export function AddressList({ rows, canArchive }: { rows: Rows; canArchive: boolean }) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const query = search.trim().toLowerCase().replace(/\s+/g, " ");
  const phoneQuery = /^[+\d(). -]+$/.test(query) ? query.replace(/\D/g, "") : "";
  const filtered = rows.filter((row) => {
    if (filter === "missing" && !row.missing.length) return false;
    if (filter === "repeated" && !row.repeated.length) return false;
    if (phoneQuery && row.phone.replace(/\D/g, "").includes(phoneQuery)) return true;
    return [row.name, row.email, row.phone, row.address].some((value) =>
      value.toLowerCase().replace(/\s+/g, " ").includes(query)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          type="search"
          aria-label="Search address submissions"
          placeholder="Search name, email, phone or address"
          className="h-11"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Filter address submissions"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="h-11 rounded-lg border border-input bg-background px-3 text-base sm:text-sm"
        >
          <option value="all">All submissions</option>
          <option value="missing">Incomplete ({rows.filter((row) => row.missing.length).length})</option>
          <option value="repeated">Possible duplicates ({rows.filter((row) => row.repeated.length).length})</option>
        </select>
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm text-muted-foreground">
        <p role="status">{filtered.length} of {rows.length} submissions</p>
        {!canArchive && <p>Archiving requires the database recovery safeguards.</p>}
      </div>
      {filtered.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">No matching addresses.</p>
      )}
      <ul className="divide-y border-y">
        {filtered.map((row) => (
          <li
            key={row.id}
            className="grid min-w-0 gap-3 py-4 text-sm [overflow-wrap:anywhere] md:grid-cols-[1.2fr_1.3fr_1.5fr] md:gap-6"
          >
            <div className="space-y-1">
              <h2 className="font-medium">{row.name || "Unnamed submission"}</h2>
              <p className="text-xs text-muted-foreground">{row.date}</p>
              {row.missing.length > 0 && (
                <p className="text-xs text-destructive">Missing {row.missing.join(", ")}</p>
              )}
              {row.repeated.length > 0 && (
                <p className="text-xs font-medium">Shared {row.repeated.join(", ")}</p>
              )}
            </div>
            <div>
              {row.email && <a href={`mailto:${row.email}`} className="block hover:underline">{row.email}</a>}
              {row.phone && <a href={`tel:${row.phone}`} className="block hover:underline">{row.phone}</a>}
            </div>
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
              <p className="whitespace-pre-line">{row.address || "No address yet"}</p>
              <div className="flex max-w-full items-center gap-1 [&>button]:min-h-11 [&>button]:min-w-11">
                {row.address && <CopyButton url={row.address} label="Address" />}
                {canArchive && <DeleteSubmissionButton id={row.id} name={row.name} />}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
