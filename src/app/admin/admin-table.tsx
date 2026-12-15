"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { InviteTrashButton } from "./invite-trash-button";
import { attendanceStatus } from "./attendance";

export interface InviteRow {
  id: string;
  partial?: boolean;
  guests: {
    id: string;
    name: string;
    attendingFriday: boolean | null;
    attendingSaturday: boolean | null;
    email: string | null;
    phone: string | null;
    mainCoursePreference: string | null;
    dietaryRestrictions: string | null;
    plusOneName: string | null;
  }[];
  hotelBooking: {
    willBook: boolean | null;
    bookingComplete: boolean;
  } | null;
}

type SortKey = "name";

const HOTEL_OPTIONS = [
  { value: "booking", label: "Booking" },
  { value: "booked", label: "Booked" },
  { value: "declined_hotel", label: "Declined" },
] as const;

const HOTEL_LABELS: Record<string, string> = {
  booking: "Booking",
  booked: "Booked",
  declined_hotel: "Declined",
};

export function AdminTable({ invites }: { invites: InviteRow[] }) {
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<Set<string>>(new Set());
  const [filterHotel, setFilterHotel] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const statuses = new Set(invites.flatMap((inv) => inv.guests.map(attendanceStatus)));
  const statusOptions = [
    { value: "attending", label: "Attending" },
    { value: "pending", label: "Pending" },
  ];

  function toggleFilter(
    current: Set<string>,
    setter: (s: Set<string>) => void,
    value: string
  ) {
    const next = new Set(current);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  }

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  const activeFilters: { label: string; clear: () => void }[] = [];
  for (const v of filterStatus) {
    const opt = statusOptions.find((o) => o.value === v);
    if (opt)
      activeFilters.push({
        label: `Status: ${opt.label}`,
        clear: () => toggleFilter(filterStatus, setFilterStatus, v),
      });
  }
  for (const v of filterHotel) {
    activeFilters.push({
      label: `Hotel: ${HOTEL_LABELS[v] ?? v}`,
      clear: () => toggleFilter(filterHotel, setFilterHotel, v),
    });
  }
  const filtered = useMemo(() => {
    let result = invites;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((inv) => {
        return inv.guests.some(
          (g) =>
            g.name.toLowerCase().includes(q) ||
            g.plusOneName?.toLowerCase().includes(q) ||
            g.email?.toLowerCase().includes(q) ||
            g.phone?.includes(q)
        );
      });
    }

    if (filterStatus.size > 0) {
      result = result.filter((inv) =>
        inv.guests.some((guest) => filterStatus.has(attendanceStatus(guest)))
      );
    }

    if (filterHotel.size > 0) {
      result = result.filter((inv) => {
        if (filterHotel.has("booking") && inv.hotelBooking?.willBook === true && !inv.hotelBooking?.bookingComplete) return true;
        if (filterHotel.has("booked") && inv.hotelBooking?.bookingComplete === true) return true;
        if (filterHotel.has("declined_hotel") && inv.hotelBooking?.willBook === false && !inv.hotelBooking.bookingComplete) return true;
        return false;
      });
    }

    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortKey === "name") {
        const nameA = a.guests[0]?.name ?? "";
        const nameB = b.guests[0]?.name ?? "";
        cmp = nameA.localeCompare(nameB);
      }
      return sortAsc ? cmp : -cmp;
    });

    return result;
  }, [
    invites,
    search,
    filterStatus,
    filterHotel,
    sortKey,
    sortAsc,
  ]);

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (sortAsc ? " \u2191" : " \u2193") : "";

  return (
    <div className="space-y-3">
      {/* Search + Filter button */}
      <div className="flex gap-2">
        <Input
          aria-label="Search RSVP guests"
          placeholder="Search guests, email, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1"
        />
        <Popover>
          <PopoverTrigger
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-input bg-transparent px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground cursor-pointer"
          >
            Filters
            {activeFilters.length > 0 && (
              <span className="ml-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px]">
                {activeFilters.length}
              </span>
            )}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 space-y-4">
            {(statuses.size > 1 || filterStatus.size > 0) && (
              <>
                <FilterSection
                  label="Status"
                  options={statusOptions}
                  selected={filterStatus}
                  onToggle={(v) => toggleFilter(filterStatus, setFilterStatus, v)}
                />
                <Separator />
              </>
            )}
            <FilterSection
              label="Hotel"
              options={HOTEL_OPTIONS}
              selected={filterHotel}
              onToggle={(v) => toggleFilter(filterHotel, setFilterHotel, v)}
            />
            {activeFilters.length > 0 && (
              <>
                <Separator />
                <button
                  onClick={() => {
                    setFilterStatus(new Set());
                    setFilterHotel(new Set());
                  }}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  Clear all filters
                </button>
              </>
            )}
          </PopoverContent>
        </Popover>
      </div>

      {/* Active filter tags */}
      {activeFilters.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {activeFilters.map((f) => (
            <span
              key={f.label}
              className="inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-sm bg-secondary text-secondary-foreground border border-border"
            >
              {f.label}
              <button
                aria-label={`Remove ${f.label} filter`}
                onClick={f.clear}
                className="ml-0.5 hover:text-foreground text-muted-foreground cursor-pointer"
              >
                &times;
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Count */}
      <p className="text-xs text-muted-foreground">
        {filtered.length} RSVP{filtered.length !== 1 ? "s" : ""}
        {search && ` matching \u201c${search}\u201d`}
      </p>

      <Table className="max-md:block">
        <TableHeader className="max-md:block">
          <TableRow className="max-md:block">
            <TableHead aria-sort={sortAsc ? "ascending" : "descending"}>
              <button type="button" className="cursor-pointer" onClick={() => toggleSort("name")}>
                Guests{sortIndicator("name")}
              </button>
            </TableHead>
            <TableHead className="max-md:hidden">Status</TableHead>
            <TableHead className="max-md:hidden">Contact &amp; meal</TableHead>
            <TableHead className="max-md:hidden">Hotel</TableHead>
            <TableHead className="w-10 max-md:hidden"><span className="sr-only">Actions</span></TableHead>
          </TableRow>
        </TableHeader>
        {filtered.map((invite) => (
          <TableBody key={invite.id} className="border-b last:border-b-0 max-md:block max-md:py-3">
            {invite.guests.map((guest, index) => (
              <TableRow key={guest.id} className="border-0 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:items-baseline">
                <TableCell className="wrap-anywhere whitespace-normal max-md:py-1">
                  <Link
                    href={`/admin/rsvp/${invite.id}`}
                    className="block underline-offset-4 decoration-muted-foreground/50 transition-colors hover:underline"
                  >
                    {guest.name}
                    {guest.plusOneName && (
                      <span className="text-muted-foreground"> + {guest.plusOneName}</span>
                    )}
                    {index === 0 && invite.partial && (
                      <span className="block text-xs text-muted-foreground">View full group</span>
                    )}
                  </Link>
                </TableCell>
                <TableCell className="max-md:py-1 max-md:text-right">
                  <Badge variant={attendanceStatus(guest) === "attending" ? "secondary" : "outline"} className="text-xs">
                    {guest.attendingFriday && guest.attendingSaturday ? "Fri+Sat"
                      : guest.attendingSaturday ? "Sat" : guest.attendingFriday ? "Fri"
                      : attendanceStatus(guest) === "declined" ? "No" : "Pending"}
                  </Badge>
                </TableCell>
                <TableCell className="wrap-anywhere whitespace-normal text-xs text-muted-foreground max-md:col-span-2 max-md:pt-0 max-md:empty:hidden">
                  {guest.email && <span>{guest.email}</span>}
                  {guest.email && guest.phone && <span> / </span>}
                  {guest.phone && <span>{guest.phone}</span>}
                  {guest.mainCoursePreference && <span className="block">Meal · {guest.mainCoursePreference}</span>}
                  {guest.dietaryRestrictions && <span className="block">Diet · {guest.dietaryRestrictions}</span>}
                </TableCell>
                {index === 0 && (
                  <>
                    <TableCell rowSpan={invite.guests.length} className="align-top text-xs text-muted-foreground max-md:hidden">
                      {hotelLabel(invite.hotelBooking)}
                    </TableCell>
                    <TableCell rowSpan={invite.guests.length} className="align-top max-md:hidden">
                      {!invite.partial && <InviteTrashButton inviteId={invite.id} />}
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
            <TableRow className="md:hidden max-md:block">
              <TableCell colSpan={5} className="block px-2 py-1 text-xs text-muted-foreground">
                <Link href={`/admin/rsvp/${invite.id}`} className="flex justify-between gap-2">
                  <span>Hotel · {hotelLabel(invite.hotelBooking)}</span>
                  <span className="underline underline-offset-2">Open group</span>
                </Link>
              </TableCell>
            </TableRow>
          </TableBody>
        ))}
      </Table>
    </div>
  );
}

function hotelLabel(hotel: InviteRow["hotelBooking"]) {
  if (hotel?.bookingComplete) return "Booked";
  if (hotel?.willBook) return "Booking";
  return hotel?.willBook === false ? "Declined" : "Pending";
}

function FilterSection({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: readonly { value: string; label: string }[];
  selected: Set<string>;
  onToggle: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="flex flex-wrap gap-1">
        {options.map((opt) => (
          <button
            key={opt.value}
            aria-pressed={selected.has(opt.value)}
            onClick={() => onToggle(opt.value)}
            className={`px-2 py-1 text-xs rounded-sm border transition-colors cursor-pointer ${
              selected.has(opt.value)
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-transparent text-muted-foreground border-border hover:border-foreground/30"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
