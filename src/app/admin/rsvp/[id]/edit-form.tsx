"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { saveRsvp } from "./actions";
import { SplitDeclineForm } from "./split-form";
import { toast } from "sonner";

interface GuestData {
  id: string;
  name: string;
  attendingFriday: boolean | null;
  attendingSaturday: boolean | null;
  email: string | null;
  phone: string | null;
  mainCoursePreference: string | null;
  dietaryRestrictions: string | null;
  plusOneName: string | null;
}

interface HotelData {
  willBook: boolean | null;
  acknowledgedPolicy: boolean;
  bookingComplete: boolean;
  bookingValue: string | null;
}

interface RsvpData {
  id: string;
  revision: string;
  maxGuests: number;
  notes: string | null;
  address: string | null;
  guests: GuestData[];
  hotelBooking: HotelData | null;
}

export function EditForm({ invite, canSplit }: { invite: RsvpData; canSplit: boolean }) {
  const [revision, setRevision] = useState(invite.revision);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [splitting, setSplitting] = useState(false);
  const [guestForms, setGuestForms] = useState(
    invite.guests.map((g) => ({ ...g }))
  );
  const [inviteForm, setInviteForm] = useState({
    maxGuests: String(invite.maxGuests),
    notes: invite.notes ?? "",
    address: invite.address ?? "",
  });
  const [hotelForm, setHotelForm] = useState({
    willBook: invite.hotelBooking?.willBook ?? null,
    bookingComplete: invite.hotelBooking?.bookingComplete ?? false,
    bookingValue: invite.hotelBooking?.bookingValue ?? "",
  });
  const draft = JSON.stringify([inviteForm, guestForms, hotelForm]);
  const [savedDraft, setSavedDraft] = useState(draft);

  function updateGuestField(
    index: number,
    field: string,
    value: string | boolean | null
  ) {
    setGuestForms((prev) =>
      prev.map((g, i) => (i === index ? { ...g, [field]: value } : g))
    );
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || splitting) return;
    setError("");
    setSaving(true);

    try {
      const hasHotel = invite.hotelBooking || hotelForm.willBook !== null ||
        hotelForm.bookingComplete || hotelForm.bookingValue.trim();
      const result = await saveRsvp({
        id: invite.id,
        revision,
        invite: {
          maxGuests: Number(inviteForm.maxGuests),
          notes: inviteForm.notes || null,
          address: inviteForm.address || null,
        },
        guestRows: guestForms.map((guest) => ({
          ...guest,
          email: guest.email || null,
          phone: guest.phone || null,
          mainCoursePreference: guest.mainCoursePreference || null,
          dietaryRestrictions: guest.dietaryRestrictions || null,
          plusOneName: guest.plusOneName || null,
        })),
        hotel: hasHotel ? { ...hotelForm, bookingValue: hotelForm.bookingValue || null } : null,
      });
      if (!result.revision) {
        setError(result.error ?? "Could not save the RSVP.");
        return;
      }
      setRevision(result.revision);
      setSavedDraft(draft);
      toast.success("RSVP saved.");
    } catch {
      setError("Could not confirm the save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
    {canSplit && (
      <SplitDeclineForm
        key={revision}
        id={invite.id}
        revision={revision}
        originalName={invite.guests[0].name}
        unsaved={draft !== savedDraft}
        busy={saving || splitting}
        setSplitting={setSplitting}
      />
    )}
    <form onSubmit={handleSave}>
      <fieldset disabled={saving || splitting} className="min-w-0 space-y-8">
      {/* RSVP settings */}
      <section className="space-y-4">
        <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground">
          RSVP Settings
        </h2>
        <Separator />
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="max-guests">Max Guests</Label>
            <Input
              id="max-guests"
              type="number"
              required
              min={guestForms.length}
              max={2147483647}
              value={inviteForm.maxGuests}
              onChange={(e) =>
                setInviteForm((f) => ({
                  ...f,
                  maxGuests: e.target.value,
                }))
              }
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="mailing-address">Mailing Address</Label>
          <Input
            id="mailing-address"
            value={inviteForm.address}
            onChange={(e) =>
              setInviteForm((f) => ({ ...f, address: e.target.value }))
            }
            placeholder="123 Main St, City, State ZIP"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="notes">Notes (internal)</Label>
          <Input
            id="notes"
            value={inviteForm.notes}
            onChange={(e) =>
              setInviteForm((f) => ({ ...f, notes: e.target.value }))
            }
            placeholder="Internal notes..."
          />
        </div>
      </section>

      {/* Guests */}
      {guestForms.map((guest, i) => (
        <section key={guest.id} className="space-y-4">
          <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground">
            Guest {i + 1}
          </h2>
          <Separator />

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <Label htmlFor={`name-${guest.id}`}>Name</Label>
              <Input
                id={`name-${guest.id}`}
                required
                maxLength={300}
                value={guest.name}
                onChange={(e) => updateGuestField(i, "name", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`friday-${guest.id}`}>Friday</Label>
              <select
                id={`friday-${guest.id}`}
                value={
                  guest.attendingFriday === null
                    ? "pending"
                    : guest.attendingFriday
                      ? "yes"
                      : "no"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  updateGuestField(
                    i,
                    "attendingFriday",
                    v === "pending" ? null : v === "yes"
                  );
                }}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              >
                <option value="pending">Pending</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`saturday-${guest.id}`}>Saturday</Label>
              <select
                id={`saturday-${guest.id}`}
                value={
                  guest.attendingSaturday === null
                    ? "pending"
                    : guest.attendingSaturday
                      ? "yes"
                      : "no"
                }
                onChange={(e) => {
                  const v = e.target.value;
                  updateGuestField(
                    i,
                    "attendingSaturday",
                    v === "pending" ? null : v === "yes"
                  );
                }}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
              >
                <option value="pending">Pending</option>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor={`email-${guest.id}`}>Email</Label>
              <Input
                id={`email-${guest.id}`}
                type="email"
                value={guest.email ?? ""}
                onChange={(e) => updateGuestField(i, "email", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`phone-${guest.id}`}>Phone</Label>
              <Input
                id={`phone-${guest.id}`}
                type="tel"
                value={guest.phone ?? ""}
                onChange={(e) => updateGuestField(i, "phone", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor={`meal-${guest.id}`}>Main Course</Label>
              <Input
                id={`meal-${guest.id}`}
                value={guest.mainCoursePreference ?? ""}
                onChange={(e) =>
                  updateGuestField(i, "mainCoursePreference", e.target.value)
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`diet-${guest.id}`}>Dietary</Label>
              <textarea
                id={`diet-${guest.id}`}
                rows={3}
                className="w-full resize-y rounded-lg border border-input bg-transparent px-2.5 py-1 text-base focus-visible:outline-ring md:text-sm"
                value={guest.dietaryRestrictions ?? ""}
                onChange={(e) =>
                  updateGuestField(i, "dietaryRestrictions", e.target.value)
                }
              />
            </div>
            <div className="col-span-2 space-y-2">
              <Label htmlFor={`plus-one-${guest.id}`}>Legacy +1 (excluded from totals)</Label>
              <Input
                id={`plus-one-${guest.id}`}
                value={guest.plusOneName ?? ""}
                onChange={(e) =>
                  updateGuestField(i, "plusOneName", e.target.value)
                }
              />
            </div>
          </div>
        </section>
      ))}

      {/* Hotel Booking */}
      <section className="space-y-4">
        <h2 className="text-xs tracking-[0.3em] uppercase text-muted-foreground">
          Hotel Booking
        </h2>
        <Separator />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="will-book">Will Book</Label>
            <select
              id="will-book"
              value={
                hotelForm.willBook === null
                  ? "pending"
                  : hotelForm.willBook
                    ? "yes"
                    : "no"
              }
              onChange={(e) => {
                const v = e.target.value;
                setHotelForm((f) => ({
                  ...f,
                  willBook: v === "pending" ? null : v === "yes",
                }));
              }}
              className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm"
            >
              <option value="pending">Pending</option>
              <option value="yes">Yes</option>
              <option value="no">No</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="booking-value">Booking Value ($)</Label>
            <Input
              id="booking-value"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={hotelForm.bookingValue}
              onChange={(e) =>
                setHotelForm((f) => ({
                  ...f,
                  bookingValue: e.target.value,
                }))
              }
            />
          </div>
          <div className="flex items-end pb-1">
            <div className="flex items-center gap-2">
              <Checkbox
                id="booking-complete"
                checked={hotelForm.bookingComplete}
                onCheckedChange={(v) =>
                  setHotelForm((f) => ({
                    ...f,
                    bookingComplete: v === true,
                  }))
                }
              />
              <Label htmlFor="booking-complete">Booking complete</Label>
            </div>
          </div>
        </div>
      </section>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button type="submit" disabled={saving} className="w-full">
        {saving ? "Saving..." : "Save Changes"}
      </Button>
      </fieldset>
    </form>
    </>
  );
}
