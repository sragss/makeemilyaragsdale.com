import React from "react";
import { emailLink } from "../lib/weekend-links";
import { site, rides } from "../lib/weekend";

export const subject = "A few details for our weekend in San Miguel";
const link = { color: "#514f22", textDecoration: "underline" };
const heading = {
  display: "block",
  margin: "24px 0 6px",
  fontFamily: "Georgia, 'Times New Roman', serif",
  color: "#5b5b25",
  fontSize: 20,
  lineHeight: "27px",
  fontWeight: 400,
  fontStyle: "italic",
};
const paragraph = { margin: "0 0 16px" };

export function WeekendEmail({ token }: { token?: string }) {
  return (
    <div
      style={{
        backgroundColor: "#fffaf0",
        color: "#362f28",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: 16,
        lineHeight: "25px",
        maxWidth: 600,
        margin: "0 auto",
        padding: "28px 6%",
        textAlign: "left",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Hosted image for email clients. */}
      <img
        src={site + "/images/sandelogo.png"}
        width="36"
        alt=""
        style={{ display: "block", margin: "0 auto 24px" }}
      />
      <p style={paragraph}>Hi everyone!</p>
      <p style={paragraph}>
        We can’t wait to see you in San Miguel in February! We know it’s a big
        trip, and it means the world to us that you’re making it.
      </p>
      <p style={paragraph}>
        Please <a href={emailLink("whatsapp", token)} style={link}>join our WhatsApp group</a> before
        you head down. We’ll share shuttle pickup details and any other live
        updates throughout the weekend.
      </p>
      <p style={paragraph}>
        <strong style={heading}>Friday, Feb 26 · Welcome party</strong>
        We’ll be by the Belmond pool from <strong>noon to 3 PM</strong> with
        music and Aperol spritzes. We’d love to see you there, but feel free
        to spend the afternoon exploring town.
      </p>
      <p style={paragraph}>
        Meet us at the Belmond at <strong>5 PM</strong> for the parade to
        officially kick off the weekend. Please{" "}
        <a href={emailLink("friday", token)} style={link}>wear white</a> and shoes you can
        walk in on cobblestones. Afterwards, we’ll head up to the rooftop for
        sunset drinks and small plates. We recommend bringing a wrap or light
        jacket as the temperature drops in the evening!
      </p>
      <p style={paragraph}>
        <strong style={heading}>Saturday, Feb 27 · Wedding</strong>
        Our ceremony starts at <strong>4:30 PM</strong> at Luna Escondida.
        We will have shuttles from town to the venue. More details to follow.
      </p>
      <p style={paragraph}>
        If you’re still sorting out what to wear, here’s our{" "}
        <a href={emailLink("saturday", token)} style={link}>Enchanted Garden attire board</a>{" "}
        for a little inspiration.
      </p>
      <p style={paragraph}>
        <strong style={heading}>Getting to San Miguel</strong>
        To arrange transportation upon arrival, we recommend sending a message
        on WhatsApp to{" "}
        <a href={emailLink("bajio", token)} style={link}>BajioGo {rides[0].number}</a>{" "}
        or <a href={emailLink("sma", token)} style={link}>SMA Ride {rides[1].number}</a>.
        Both offer shared shuttles and private car service from León, Mexico
        City and Querétaro to San Miguel.
      </p>
      <p style={paragraph}>
        Once you’ve booked, please{" "}
        <a href={emailLink("travel", token)} style={link}>share your flights and hotel
        with us privately</a> so we can connect you with other guests arriving
        around the same time.
      </p>
      <p style={paragraph}>
        For anything else, check the <a href={emailLink("guide", token)} style={link}>weekend guide</a>{" "}
        or <a href={emailLink("poncho", token)} style={link}>ask Poncho</a>, our wedding mule.
      </p>
      <p style={paragraph}>Hope you’re getting your dance moves warmed up 💃🪩🕺</p>
      <p style={{ ...heading, margin: 0 }}>Love,<br />Emily &amp; Sam</p>
      {token && <p style={{ marginTop: 18, fontSize: 13, lineHeight: "19px" }}>
        To help us follow up, we record which links in your email are used,
        along with the time, IP address, approximate location and browser.
      </p>}
    </div>
  );
}
