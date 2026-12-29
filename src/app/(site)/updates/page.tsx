import { WeekendEmail, subject } from "@/components/weekend-email";
import Link from "next/link";
import { Poncho } from "@/components/poncho";
import { fridayBoard, saturdayBoard, rides, weekend } from "@/lib/weekend";
import { Assistants } from "./assistants";
import { Trip } from "./trip";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Weekend updates · Emily & Sam",
  robots: { index: false },
};
const button =
  "inline-flex justify-center rounded-full bg-[#3f401e] px-6 py-3 font-medium text-[#fff8e4] hover:bg-[#585a25]";
const heading = "font-edict text-3xl italic leading-tight";
const section = "scroll-mt-14 border-t border-[#414222]/30 py-8";

export default function Updates() {
  const invite = process.env.WEDDING_WHATSAPP_URL?.trim();
  const ready =
    invite &&
    /^https:\/\/chat\.whatsapp\.com\/[\w-]{15,40}(\?[\w=&-]+)?$/.test(invite);
  return (
    <article className="flex-1 bg-[#f8edce] font-inter text-[15px] leading-relaxed text-[#38391c] [&_a.underline]:underline-offset-4">
      <div className="mx-auto max-w-3xl px-5 sm:px-10">
        <header className="py-9 text-center sm:py-12">
          <p className="font-edict text-xs uppercase tracking-[0.2em]">
            San Miguel de Allende · Feb 26–27, 2027
          </p>
          <h1 className="my-4 font-edict text-5xl italic sm:text-6xl">
            Weekend updates
          </h1>
          <p className="mx-auto mb-5 max-w-md">
            We’re so excited you’re making the trip! We’ll post shuttle pickups
            and day-of changes on WhatsApp and keep this page up to date.
          </p>
          {ready ? (
            <>
              <a className={button} href={invite} rel="noreferrer">
                Join our WhatsApp group →
              </a>
              <p className="mt-2 text-xs">
                Other guests may see your number. Please keep the invite within
                our group.
              </p>
            </>
          ) : (
            <p className="font-semibold">
              Our WhatsApp invite will appear here soon.
            </p>
          )}
          <nav
            aria-label="Weekend shortcuts"
            className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm underline"
          >
            <a href="#travel">Share travel plans</a>
            <a href="#rides">Airport rides</a>
            <Link href="/faq">Ask Poncho</Link>
          </nav>
        </header>
        <section className={section}>
          <p className="mb-5 text-xs uppercase tracking-[0.15em]">
            All times local to San Miguel
          </p>
          <div className="grid gap-8 sm:grid-cols-2">
            {["Friday, Feb 26", "Saturday, Feb 27"].map((day, i) => (
              <div key={day}>
                <h2 className={heading}>{day}</h2>
                <a
                  className="mt-2 inline-block font-semibold underline"
                  href={i ? saturdayBoard : fridayBoard}
                >
                  {i ? "Enchanted Garden attire" : "Wear white for the evening"}{" "}
                  ↗
                </a>
                {weekend.slice(i * 3, i * 3 + 3).map((event) => (
                  <p key={event.time} className="mt-4">
                    <strong>{event.time}</strong> · {event.detail}
                  </p>
                ))}
              </div>
            ))}
          </div>
          <p className="mt-6">
            Friday starts at Belmond Casa de Sierra Nevada. Bring your finest
            trunks or spend the afternoon exploring town. Pack a wrap for sunset
            and flats or block heels for Saturday’s garden paths.
          </p>
          <p className="mt-3">
            Saturday shuttle times and pickup locations will follow.
          </p>
        </section>
        <section id="rides" className={section}>
          <h2 className={heading}>Airport rides</h2>
          <p className="mt-2">
            Book ahead by phone or WhatsApp. Have your flight number, arrival
            time, group size and destination handy.
          </p>
          {rides.map((r) => (
            <div
              key={r.name}
              className="mt-4 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <strong>{r.name}</strong> · {r.description}
              </div>
              <div className="flex gap-4">
                <a className="underline" href={r.call}>
                  {r.number}
                </a>
                <a className="underline" href={r.chat}>
                  WhatsApp ↗
                </a>
              </div>
            </div>
          ))}
          <Link className="mt-5 inline-block underline" href="/travel">
            Airports, hotels &amp; more drivers →
          </Link>
        </section>
        <section id="travel" className={section}>
          <h2 className={heading}>Traveling together?</h2>
          <p className="my-3">
            Share whatever you’ve booked so we can help coordinate rides. Only
            the wedding organizers will see your plans. Please leave out booking
            codes. You’ll still need to reserve your ride.
          </p>
          {process.env.TRAVEL_PLANS_ENABLED === "true" ? (
            <Trip />
          ) : (
            <p>
              Reply privately to our wedding email with your names, flight
              numbers, dates, local times, airports and hotel. Let us know if
              you’d like an introduction to guests arriving around the same
              time.
            </p>
          )}
        </section>
        <section className={section}>
          <Link href="/faq" className="flex items-center gap-5">
            <span className="w-24 shrink-0">
              <Poncho />
            </span>
            <span>
              <span className={heading}>Ask Poncho →</span>
              <span className="mt-1 block">
                Our mule knows the schedule, what to wear and where to eat.
              </span>
            </span>
          </Link>
          <Assistants />
        </section>
        {process.env.WEEKEND_EMAIL_SENT === "true" && (
          <section className={section}>
            <h2 className={heading}>Past emails</h2>
            <details className="mt-4">
              <summary className="cursor-pointer underline">{subject}</summary>
              <WeekendEmail />
            </details>
          </section>
        )}
      </div>
    </article>
  );
}
