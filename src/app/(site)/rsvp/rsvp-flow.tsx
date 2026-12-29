"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "framer-motion";
import { CheckIcon, PlusIcon, XIcon } from "lucide-react";
import { BotanicalConfetti } from "@/components/botanicals";
import { SAndELogo } from "@/components/logos";
import { guestNameKey, isCombinedName } from "@/lib/guest-name";
import { useFormReady } from "@/lib/use-form-ready";
import { submitRsvp } from "./actions";
import { AttendToggle } from "./attend-toggle";
import { DietaryPicker } from "./dietary-picker";
import { MainCoursePicker } from "./main-course-picker";
import { getSubmissionId } from "./submission-id";

interface GuestFormData {
  clientId: string;
  name: string;
  coming: boolean;
  attendingFriday: boolean;
  attendingSaturday: boolean;
  mainCoursePreference: string;
  dietaryRestrictions: string;
  dietaryNotes: string;
}

const HOTEL_CONFETTI_COLORS = ["#d2cf53"] as const;
const ERROR_STYLE =
  "border-l-2 border-[#ffe0d6] bg-garden-moss px-4 py-3 font-serif text-base leading-snug text-garden-cream";

const RSVP_STEPS = [
  { id: "details", label: "Details", eyebrow: "", title: "", subtitle: "" },
  {
    id: "rsvp",
    label: "RSVP",
    eyebrow: "",
    title: "RSVP",
    subtitle: "",
  },
  { id: "meal", label: "Meal", eyebrow: "", title: "Meal", subtitle: "" },
  { id: "stay", label: "Stay", eyebrow: "", title: "Belmond", subtitle: "" },
] as const;

type RsvpStep = (typeof RSVP_STEPS)[number]["id"];

const panelVariants = {
  initial: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 28 : -28,
    filter: "blur(2px)",
  }),
  animate: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -28 : 28,
    filter: "blur(2px)",
  }),
};

function createGuest(index: number): GuestFormData {
  return {
    clientId: `guest-${index}`,
    name: "",
    coming: true,
    attendingFriday: true,
    attendingSaturday: true,
    mainCoursePreference: "",
    dietaryRestrictions: "",
    dietaryNotes: "",
  };
}

type GuestReply = Pick<GuestFormData, "name" | "attendingFriday" | "attendingSaturday">;

function describeReply(guest: GuestReply) {
  if (guest.attendingFriday && guest.attendingSaturday) return "Friday and Saturday";
  if (guest.attendingFriday) return "Friday only";
  if (guest.attendingSaturday) return "Saturday only";
  return "Declined";
}

export function RsvpFlow() {
  const reducedMotion = useReducedMotion();
  const [replies, setReplies] = useState<GuestReply[] | null>(null);
  const confirmationRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (replies) confirmationRef.current?.focus();
  }, [replies]);

  if (!replies) return <RsvpForm onComplete={setReplies} />;

  const attending = replies.some((guest) => guest.attendingFriday || guest.attendingSaturday);
  return (
    <>
      {attending && !reducedMotion && <BotanicalConfetti />}
      <InvitationCard>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.4 }}
          className="py-9 text-center"
        >
          <p className="font-edict text-[11px] uppercase tracking-[0.38em] text-garden-cream/80 sm:text-[10px] sm:tracking-[0.45em]">
            Reply received
          </p>
          <h2
            ref={confirmationRef}
            tabIndex={-1}
            className="mt-4 outline-none font-eros text-[3.35rem] font-normal uppercase leading-none text-garden-cream sm:text-6xl"
          >
            {attending ? "See you there" : "You’ll be missed"}
          </h2>
          {attending && (
            <p className="mx-auto mt-6 max-w-sm font-serif text-xl italic leading-snug text-garden-cream/88 sm:text-lg">
              We can’t wait to celebrate with you in San Miguel.
            </p>
          )}
          <ul className="mx-auto mt-6 max-w-md divide-y divide-garden-cream/25 border-y border-garden-cream/25 text-left font-serif text-lg">
            {replies.map((guest) => (
              <li key={guest.name} className="flex flex-wrap justify-between gap-x-4 py-3">
                <span className="wrap-anywhere">{guest.name}</span>
                <span className="italic">{describeReply(guest)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-5 font-serif text-base leading-snug">
            If your plans change, please reach out to Emily or Sam.
          </p>
        </motion.div>
      </InvitationCard>
    </>
  );
}

function RsvpForm({ onComplete }: { onComplete: (replies: GuestReply[]) => void }) {
  const [currentStep, setCurrentStep] = useState<RsvpStep>("details");
  const [stepDirection, setStepDirection] = useState(1);
  const [changingStep, setChangingStep] = useState(false);
  const [guestData, setGuestData] = useState<GuestFormData[]>([
    createGuest(1),
  ]);
  const [hotelWillBook, setHotelWillBook] = useState<boolean | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [showHotelConfetti, setShowHotelConfetti] = useState(false);
  const reducedMotion = useReducedMotion();
  const lastAttempt = useRef<{ payload: string; id: string } | null>(null);
  const inFlight = useRef(false);
  const nextGuestNumber = useRef(2);

  const acceptedGuestEntries = guestData
    .map((guest, index) => ({ guest, index }))
    .filter(({ guest }) => guest.coming);
  const hasAcceptedGuests = acceptedGuestEntries.length > 0;
  const currentStepIndex = RSVP_STEPS.findIndex((step) => step.id === currentStep);
  const currentStepIsFinal =
    currentStep === "stay" || (currentStep === "rsvp" && !hasAcceptedGuests);
  const nameErrors = getNameErrors(guestData);
  const issue = getStepIssue(currentStep, guestData, nameErrors, hotelWillBook);

  function updateGuest(
    index: number,
    field: keyof GuestFormData,
    value: string | boolean
  ) {
    setSubmitError("");
    setGuestData((prev) =>
      prev.map((guest, i) =>
        i === index ? { ...guest, [field]: value } : guest
      )
    );
  }

  function addGuest() {
    const guest = createGuest(nextGuestNumber.current++);
    setGuestData((prev) => [...prev, guest]);
    setSubmitError("");
    requestAnimationFrame(() => document.getElementById(`name-${guest.clientId}`)?.focus());
  }

  function removeGuest(index: number) {
    const remaining = guestData.filter((_, i) => i !== index);
    const neighbor = remaining[Math.min(index, remaining.length - 1)];
    setGuestData(remaining);
    setSubmitError("");
    requestAnimationFrame(() => document.getElementById(`name-${neighbor.clientId}`)?.focus());
  }

  function changeStep(direction: 1 | -1) {
    const step = RSVP_STEPS[currentStepIndex + direction];
    if (!step || changingStep || inFlight.current) return;
    setChangingStep(true);
    setAttempted(false);
    setSubmitError("");
    setStepDirection(direction);
    setCurrentStep(step.id);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changingStep || inFlight.current) return;
    if (issue) {
      setAttempted(true);
      document.getElementById(issue.target)?.focus();
      return;
    }
    if (!currentStepIsFinal) {
      changeStep(1);
      return;
    }

    inFlight.current = true;
    setSubmitting(true);
    setSubmitError("");
    try {
      const guests = guestData.map((guest) => ({
        name: guest.name.trim(),
        attendingFriday: guest.coming && guest.attendingFriday,
        attendingSaturday: guest.coming && guest.attendingSaturday,
        email: "",
        phone: "",
        mainCoursePreference: guest.coming && guest.attendingSaturday ? guest.mainCoursePreference : "",
        dietaryRestrictions: guest.coming
          ? [guest.dietaryRestrictions, guest.dietaryNotes.trim()].filter(Boolean).join(", ")
          : "",
      }));

      const reply = {
        guests,
        hotelWillBook: hasAcceptedGuests ? hotelWillBook : undefined,
      };
      const payload = JSON.stringify(reply);
      if (lastAttempt.current?.payload !== payload) {
        lastAttempt.current = { payload, id: await getSubmissionId(payload) };
      }
      const result = await submitRsvp({ submissionId: lastAttempt.current.id, ...reply });
      if (!result.success) {
        setSubmitError(result.error);
        return;
      }
      onComplete(guests);
    } catch {
      setSubmitError(
        "We couldn’t confirm your reply. Check your connection and try again here. Your answers are still on this page."
      );
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  }

  return (
    <>
      {showHotelConfetti && !reducedMotion && (
        <BotanicalConfetti
          duration={3500}
          colors={HOTEL_CONFETTI_COLORS}
          onComplete={() => setShowHotelConfetti(false)}
        />
      )}
      <InvitationCard>
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={submitting}
          className="space-y-7 sm:space-y-8 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:-outline-offset-4 [&_button:focus-visible]:outline-current"
        >
          <motion.fieldset
            disabled={submitting}
            layout={!reducedMotion}
            transition={{ layout: { duration: 0.28, ease: [0.22, 1, 0.36, 1] } }}
            className="min-w-0 overflow-hidden"
          >
            <AnimatePresence
              mode="wait"
              initial={false}
              custom={stepDirection}
              onExitComplete={() => setChangingStep(false)}
            >
              {currentStep === "details" && (
                <StepPanel
                  key="details"
                  step="details"
                  direction={stepDirection}
                >
                  <WeekendDetails />
                </StepPanel>
              )}

              {currentStep === "rsvp" && (
                <StepPanel
                  key="rsvp"
                  step="rsvp"
                  direction={stepDirection}
                >
                  <div className="space-y-6">
                    <div className="space-y-1 text-center font-serif leading-snug">
                      <p className="text-lg">Please enter each invited guest’s name separately.</p>
                      <p>Already replied? Contact Emily or Sam to make changes.</p>
                    </div>
                    {guestData.map((guest, index) => (
                      <GuestAttendance
                        key={guest.clientId}
                        guest={guest}
                        index={index}
                        canRemove={guestData.length > 1}
                        error={attempted || guest.name.trim() ? nameErrors[index] : ""}
                        onRemove={() => removeGuest(index)}
                        onUpdate={updateGuest}
                      />
                    ))}

                    <button
                      type="button"
                      onClick={addGuest}
                      disabled={guestData.length >= 100}
                      className="flex min-h-14 w-full items-center justify-center gap-2 border border-dashed border-garden-cream/45 px-4 py-4 font-edict text-[13px] uppercase tracking-[0.2em] text-garden-cream transition-colors hover:border-garden-cream hover:bg-garden-cream/10 sm:text-[12px] sm:tracking-[0.24em]"
                    >
                      <PlusIcon aria-hidden className="size-4" />
                      Add another guest
                    </button>
                  </div>
                </StepPanel>
              )}

              {currentStep === "meal" && (
                <StepPanel key="meal" step="meal" direction={stepDirection}>
                  <div className="space-y-6">
                    {acceptedGuestEntries.map(({ guest, index }) => (
                      <GuestMealDetails
                        key={guest.clientId}
                        guest={guest}
                        index={index}
                        onUpdate={updateGuest}
                      />
                    ))}
                  </div>
                </StepPanel>
              )}

              {currentStep === "stay" && (
                <StepPanel key="stay" step="stay" direction={stepDirection}>
                  <HotelSection
                    hotelWillBook={hotelWillBook}
                    onWillBookChange={(value) => {
                      setHotelWillBook(value);
                      setSubmitError("");
                      if (value) {
                        setShowHotelConfetti(true);
                      }
                    }}
                  />
                </StepPanel>
              )}
            </AnimatePresence>
          </motion.fieldset>

          {submitError && (
            <p role="alert" className={ERROR_STYLE}>
              {submitError}
            </p>
          )}

          <StepControls
            currentStep={currentStep}
            currentStepIsFinal={currentStepIsFinal}
            currentStepHint={issue?.message ?? ""}
            showError={attempted && Boolean(issue)}
            submitting={submitting}
            changingStep={changingStep}
            onBack={() => changeStep(-1)}
          />
        </form>
      </InvitationCard>
    </>
  );
}

function getNameErrors(guests: GuestFormData[]) {
  const seen = new Set<string>();
  return guests.map(({ name }) => {
    const key = guestNameKey(name);
    if (!key) return "Please enter a guest’s name.";
    if (isCombinedName(name)) return "Use “Add another guest” to enter each person separately.";
    if (seen.has(key)) return "This name is already listed. Add a middle name or suffix if needed.";
    seen.add(key);
    return "";
  });
}

function getStepIssue(
  step: RsvpStep,
  guests: GuestFormData[],
  nameErrors: string[],
  hotelWillBook: boolean | undefined
) {
  if (step === "rsvp") {
    for (const [index, guest] of guests.entries()) {
      if (nameErrors[index]) {
        return {
          target: `name-${guest.clientId}`,
          message: guest.name.trim() ? "Check the highlighted guest name." : `Enter a name for guest ${index + 1}.`,
        };
      }
      if (guest.coming && !guest.attendingFriday && !guest.attendingSaturday) {
        return {
          target: `friday-${guest.clientId}`,
          message: `Choose an event for ${guest.name.trim()} or select “Regretfully decline”.`,
        };
      }
    }
  }
  if (step === "meal") {
    const guest = guests.find((guest) => guest.coming && guest.attendingSaturday && !guest.mainCoursePreference);
    if (guest) {
      return {
        target: `main-course-${guest.clientId}`,
        message: `Choose a main course for ${guest.name.trim()}.`,
      };
    }
  }
  if (step === "stay" && hotelWillBook === undefined) {
    return {
      target: "hotel-yes",
      message: "Please let us know if you plan to stay at the Belmond.",
    };
  }
}

function InvitationCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full overflow-hidden bg-[#605f26] text-garden-cream shadow-[0_2px_6px_rgba(0,0,0,0.12),0_34px_80px_-22px_rgba(28,17,9,0.55)]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.08] mix-blend-overlay"
        style={{
          backgroundImage: "url(/images/noise.webp)",
          backgroundSize: "200px 200px",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-2 border-2 border-garden-cream/45 sm:inset-3 sm:border-[3px]"
      />
      <div className="relative px-6 py-10 sm:px-10 sm:py-12 lg:px-12">
        <div className="mb-8 flex justify-center">
          <SAndELogo className="h-16 w-auto text-[#d2cf53] sm:h-20" />
        </div>
        {children}
      </div>
    </div>
  );
}

function StepPanel({
  step,
  direction,
  children,
}: {
  step: RsvpStep;
  direction: number;
  children: React.ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const isPresent = useIsPresent();
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    if (step !== "details") {
      sectionRef.current?.querySelector("h3")?.focus();
    }
  }, [step]);

  const stepDetails = RSVP_STEPS.find((item) => item.id === step);

  if (!stepDetails) return null;

  return (
    <motion.section
      ref={sectionRef}
      inert={!isPresent}
      custom={direction}
      variants={panelVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {stepDetails.title ? (
        <SectionHeading
          eyebrow={stepDetails.eyebrow}
          title={stepDetails.title}
          subtitle={stepDetails.subtitle}
        />
      ) : null}
      {children}
    </motion.section>
  );
}

function StepControls({
  currentStep,
  currentStepIsFinal,
  currentStepHint,
  showError,
  submitting,
  changingStep,
  onBack,
}: {
  currentStep: RsvpStep;
  currentStepIsFinal: boolean;
  currentStepHint: string;
  showError: boolean;
  submitting: boolean;
  changingStep: boolean;
  onBack: () => void;
}) {
  const isFirstStep = currentStep === "details";
  const ready = useFormReady();

  return (
    <div className="space-y-3 border-t border-garden-cream/25 pt-6">
      <noscript>Enable JavaScript to send your RSVP.</noscript>
      <p
        aria-live="polite"
        id="rsvp-hint"
        className={showError ? `${ERROR_STYLE} wrap-anywhere` : "text-center font-serif text-base italic leading-snug text-garden-cream wrap-anywhere empty:hidden"}
      >
        {currentStepHint}
      </p>
      <div
        className={`grid gap-2 ${
          isFirstStep ? "grid-cols-1" : "grid-cols-[0.72fr_1fr]"
        }`}
      >
        {!isFirstStep && (
          <button
            type="button"
            onClick={onBack}
            disabled={submitting || changingStep}
            className="min-h-14 border border-garden-cream/45 px-4 py-3 font-edict text-[12px] uppercase tracking-[0.24em] text-garden-cream transition-colors hover:border-garden-cream hover:bg-garden-cream/10 disabled:cursor-not-allowed disabled:opacity-35"
          >
            Back
          </button>
        )}
        <button
          type="submit"
          aria-describedby={currentStepHint ? "rsvp-hint" : undefined}
          disabled={!ready || submitting || changingStep}
          className="min-h-14 border border-[#d2cf53] bg-[#d2cf53] px-5 py-3 font-edict text-[13px] font-medium uppercase tracking-[0.24em] text-[#3f3e19] transition-colors hover:bg-transparent hover:text-[#d2cf53] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#d2cf53] disabled:hover:text-[#3f3e19] sm:text-[12px]"
        >
          {!ready ? "Loading…" : currentStepIsFinal
            ? submitting
              ? "Submitting"
              : "Send reply"
            : currentStep === "details"
              ? "RSVP"
              : "Continue"}
        </button>
      </div>
    </div>
  );
}

function WeekendDetails() {
  return (
    <div className="py-6 text-center sm:py-10">
      <h2 className="font-eros font-normal uppercase leading-[0.85] text-garden-cream">
        <span className="block text-[3.25rem] sm:text-[4.5rem]">Kindly</span>
        <span className="mt-1 block text-[5.75rem] sm:text-[8rem]">Reply</span>
      </h2>
      <p className="mt-8 text-garden-cream sm:mt-10">
        <span className="font-edict text-[1.35rem] italic sm:text-[1.55rem]">
          by
        </span>
        <span className="ml-3 font-edict text-[1.35rem] uppercase tracking-[0.12em] sm:ml-4 sm:text-[1.55rem]">
          December 15, 2026
        </span>
      </p>
    </div>
  );
}

function GuestAttendance({
  guest,
  index,
  canRemove,
  error,
  onRemove,
  onUpdate,
}: {
  guest: GuestFormData;
  index: number;
  canRemove: boolean;
  error: string;
  onRemove: () => void;
  onUpdate: (
    index: number,
    field: keyof GuestFormData,
    value: string | boolean
  ) => void;
}) {
  const name = guest.name.trim();

  return (
    <section aria-label={`Guest ${index + 1}`} className="space-y-4 border-t border-garden-cream/22 pt-6 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <FieldGroup
          htmlFor={`name-${guest.clientId}`}
          label={canRemove ? `Guest ${index + 1} name` : "Guest name"}
          required
        >
          <InvitationInput
            id={`name-${guest.clientId}`}
            autoComplete={`section-guest${index + 1} name`}
            autoCapitalize="words"
            maxLength={300}
            required
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `error-${guest.clientId}` : undefined}
            placeholder="Full name"
            value={guest.name}
            onChange={(event) =>
              onUpdate(index, "name", event.target.value)
            }
          />
        </FieldGroup>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${name || `guest ${index + 1}`}`}
            className="flex size-11 shrink-0 items-center justify-center border border-garden-cream/35 text-garden-cream/75 transition-colors hover:border-garden-cream hover:bg-garden-cream hover:text-garden-olive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-garden-cream sm:mb-1 sm:size-9"
          >
            <XIcon aria-hidden className="size-4" />
          </button>
        )}
      </div>
      {error && (
        <p id={`error-${guest.clientId}`} role="alert" className={ERROR_STYLE}>
          {error}
        </p>
      )}

      <AttendToggle
        attending={guest.coming}
        onChange={(value) => onUpdate(index, "coming", value)}
      />
      {guest.coming && (
        <EventCheckboxes
          guest={guest}
          onFridayChange={(value) => onUpdate(index, "attendingFriday", value)}
          onSaturdayChange={(value) => onUpdate(index, "attendingSaturday", value)}
        />
      )}
    </section>
  );
}

function GuestMealDetails({
  guest,
  index,
  onUpdate,
}: {
  guest: GuestFormData;
  index: number;
  onUpdate: (
    index: number,
    field: keyof GuestFormData,
    value: string | boolean
  ) => void;
}) {
  return (
    <section aria-label={guest.name.trim()} className="space-y-5 border-l border-garden-cream/25 pl-5">
      <p className="wrap-anywhere font-edict text-[1.65rem] italic leading-tight text-garden-cream sm:text-[1.85rem]">
        {guest.name.trim()}
      </p>
      {guest.attendingSaturday ? (
        <MainCoursePicker
          value={guest.mainCoursePreference}
          onChange={(value) => onUpdate(index, "mainCoursePreference", value)}
          id={`main-course-${guest.clientId}`}
        />
      ) : (
        <p className="font-serif text-lg">Friday only · No dinner selection needed.</p>
      )}
      <DietaryPicker
        value={guest.dietaryRestrictions}
        onChange={(value) => onUpdate(index, "dietaryRestrictions", value)}
        id={`dietary-${guest.clientId}`}
      />
      <FieldGroup htmlFor={`notes-${guest.clientId}`} label="Other allergies or dietary needs" optional>
        <textarea
          id={`notes-${guest.clientId}`}
          value={guest.dietaryNotes}
          onChange={(event) => onUpdate(index, "dietaryNotes", event.target.value)}
          rows={2}
          maxLength={1900}
          className="w-full resize-y border border-garden-cream/45 bg-transparent px-3 py-2 font-serif text-base text-garden-cream focus:border-garden-cream focus:outline-none"
        />
      </FieldGroup>
    </section>
  );
}

function EventCheckboxes({
  guest,
  onFridayChange,
  onSaturdayChange,
}: {
  guest: GuestFormData;
  onFridayChange: (value: boolean) => void;
  onSaturdayChange: (value: boolean) => void;
}) {
  return (
    <div role="group" aria-label="Events" className="space-y-3">
      <FieldLabel required>Events</FieldLabel>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <ChecklistChoice
          id={`friday-${guest.clientId}`}
          selected={guest.attendingFriday}
          onClick={() => onFridayChange(!guest.attendingFriday)}
          title="Friday welcome party"
          detail="Feb 26 · Optional pool at noon, parade at 5 PM"
        />
        <ChecklistChoice
          selected={guest.attendingSaturday}
          onClick={() => onSaturdayChange(!guest.attendingSaturday)}
          title="Saturday wedding"
          detail="Feb 27, starting at 4:30 PM"
        />
      </div>
      {!guest.attendingFriday && !guest.attendingSaturday && (
        <p role="alert" className={ERROR_STYLE}>
          Choose at least one event or select “Regretfully decline”.
        </p>
      )}
    </div>
  );
}

function HotelSection({
  hotelWillBook,
  onWillBookChange,
}: {
  hotelWillBook: boolean | undefined;
  onWillBookChange: (value: boolean) => void;
}) {
  return (
    <section className="-mt-5 space-y-5">
      <p className="text-center font-edict text-[1.55rem] italic font-light leading-tight text-garden-cream sm:text-[1.9rem]">
        Casa de Sierra Nevada
      </p>
      <p className="mx-auto max-w-sm text-center font-serif text-[1.125rem] leading-snug text-garden-cream/85 sm:text-[1.215rem]">
        We have reserved the Belmond as our home base for the weekend, and we
        would love for as many of you to stay with us as possible. Please book
        early to secure a spot!
      </p>

      <hr className="border-t border-garden-cream/30" />

      <div role="group" aria-label="Planning to stay at the Belmond" className="space-y-3">
        <FieldLabel required>Planning to stay at the Belmond</FieldLabel>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ChoiceButton
            id="hotel-yes"
            selected={hotelWillBook === true}
            onClick={() => onWillBookChange(true)}
          >
            Yes
          </ChoiceButton>
          <ChoiceButton
            selected={hotelWillBook === false}
            onClick={() => onWillBookChange(false)}
          >
            No, I&apos;ll stay elsewhere
          </ChoiceButton>
        </div>
      </div>

      <a
        href="https://reservation.belmond.com/select-room?productCode=CSN&specialCodeType=groupCode&specialCodeValue=5686768&startDate=2027-02-25&endDate=2027-02-28&"
        target="_blank"
        rel="noopener noreferrer"
        className="group relative block aspect-[16/9] w-full overflow-hidden border border-garden-cream/35"
        aria-label="Belmond booking link - opens in a new tab"
      >
        <Image
          src="/images/Belmond 1 upscale.jpg"
          alt="Belmond Casa de Sierra Nevada"
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, 640px"
        />
        <div className="absolute inset-0 bg-black/25" />
        <div className="absolute inset-0 flex items-center justify-center px-6">
          <span className="font-inter inline-block border border-garden-cream/85 bg-black/15 px-8 py-3.5 text-[11px] uppercase tracking-[0.28em] text-garden-cream backdrop-blur-sm transition-colors group-hover:bg-garden-cream group-hover:text-[#493932]">
            Booking Link
          </span>
        </div>
      </a>

    </section>
  );
}

function SectionHeading({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="space-y-2 text-center">
      {eyebrow ? (
        <p className="font-edict text-[11px] uppercase tracking-[0.34em] text-[#d2cf53] sm:text-[12px] sm:tracking-[0.42em]">
          {eyebrow}
        </p>
      ) : null}
      <h3 tabIndex={-1} className="scroll-mt-24 outline-none font-eros text-[3.25rem] font-normal uppercase leading-none text-garden-cream sm:text-[4rem]">
        {title}
      </h3>
      {subtitle ? (
        <p className="font-serif text-[1.05rem] italic leading-snug text-garden-cream/85 sm:text-[1.15rem]">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}

function FieldGroup({
  htmlFor,
  label,
  required = false,
  optional = false,
  children,
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2.5">
      <FieldLabel htmlFor={htmlFor} required={required} optional={optional}>
        {label}
      </FieldLabel>
      {children}
    </div>
  );
}

function FieldLabel({
  htmlFor,
  required = false,
  optional = false,
  children,
}: {
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  const className =
    "font-edict text-[11px] font-medium uppercase tracking-[0.28em] text-garden-cream sm:text-[10px] sm:tracking-[0.36em]";

  if (htmlFor) {
    return (
      <label htmlFor={htmlFor} className={className}>
        {children}
        {required && <span className="ml-1 text-garden-cream/70">*</span>}
        {optional && (
          <span className="ml-2 text-[0.75em] tracking-[0.18em] text-garden-cream/45">
            optional
          </span>
        )}
      </label>
    );
  }

  return (
    <p className={className}>
      {children}
      {required && <span className="ml-1 text-garden-cream/70">*</span>}
      {optional && (
        <span className="ml-2 text-[0.75em] tracking-[0.18em] text-garden-cream/45">
          optional
        </span>
      )}
    </p>
  );
}

function InvitationInput({
  className = "",
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      {...props}
      className={`w-full scroll-mt-24 border-b border-garden-cream/60 bg-transparent py-3 font-serif text-[17px] text-garden-cream placeholder:text-garden-cream/80 focus:border-garden-cream focus:outline-none sm:py-2 sm:text-base ${className}`}
    />
  );
}

function ChoiceButton({
  id,
  selected,
  onClick,
  children,
}: {
  id?: string;
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      id={id}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-16 items-center gap-3 border px-4 py-3 text-left font-serif text-[1.08rem] leading-snug transition-colors sm:min-h-14 sm:text-base ${
        selected
          ? "border-garden-moss bg-garden-moss text-garden-cream"
          : "border-garden-cream bg-garden-cream text-garden-moss hover:bg-garden-cream/90"
      }`}
    >
      <span
        aria-hidden
        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-current/70"
      >
        {selected && <span className="size-2 rounded-full bg-current" />}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </button>
  );
}

function ChecklistChoice({
  id,
  selected,
  onClick,
  title,
  detail,
}: {
  id?: string;
  selected: boolean;
  onClick: () => void;
  title: string;
  detail: string;
}) {
  return (
    <button
      id={id}
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex min-h-[4.5rem] w-full items-start gap-3 border bg-garden-cream px-4 py-3.5 text-left text-garden-moss transition-colors sm:min-h-16 sm:px-3.5 sm:py-3 ${
        selected
          ? "border-garden-moss"
          : "border-garden-cream hover:bg-garden-cream/90"
      }`}
    >
      <span
        aria-hidden
        className={`mt-0.5 flex size-5 shrink-0 items-center justify-center border border-current/70 ${
          selected ? "bg-current/10" : ""
        }`}
      >
        {selected && <CheckIcon className="size-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-edict text-[12px] uppercase leading-snug tracking-[0.18em] sm:text-[11px] sm:tracking-[0.22em]">
          {title}
        </span>
        <span className="mt-1 block font-serif text-[15px] italic leading-snug opacity-80 sm:text-sm">
          {detail}
        </span>
      </span>
    </button>
  );
}
