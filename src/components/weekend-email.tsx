/* eslint-disable @next/next/no-img-element -- Email clients need ordinary hosted PNGs. */
import React, { type CSSProperties } from "react";
import { fridayBoard, saturdayBoard, site, rides } from "../lib/weekend";

export const subject = "See you in San Miguel · Emily & Sam’s wedding weekend";
const guide = site + "/updates";
const cream = "#f2e4bc";
const moss = "#514f22";
const olive = "#888834";
const ink = "#3f3e19";
const serif = "Georgia, 'Times New Roman', serif";
const link = {
  color: moss,
  textDecoration: "underline",
  textUnderlineOffset: 3,
};
const label: CSSProperties = {
  margin: "0 0 9px",
  textTransform: "uppercase",
  letterSpacing: "2px",
  fontSize: 12,
  lineHeight: "18px",
  color: moss,
};
const paragraph = { margin: "10px 0 0" };
const section = {
  borderTop: "1px solid #b7aa72",
  marginTop: 24,
  paddingTop: 22,
};
const title = {
  fontSize: 27,
  lineHeight: "32px",
  fontStyle: "italic",
  margin: 0,
  fontWeight: 400,
};
const center: CSSProperties = { textAlign: "center" };
export function WeekendEmail() {
  return (
    <div
      style={{
        backgroundColor: olive,
        padding: "18px 10px",
        fontFamily: serif,
      }}
    >
      <table
        role="presentation"
        width="100%"
        cellPadding="0"
        cellSpacing="0"
        style={{
          maxWidth: 600,
          margin: "0 auto",
          backgroundColor: cream,
          color: ink,
        }}
      >
        <tbody>
          <tr>
            <td style={{ padding: 9 }}>
              <div
                style={{
                  border: "1px solid #a59a62",
                  padding: "28px 6%",
                  fontSize: 17,
                  lineHeight: "26px",
                  fontFamily: serif,
                }}
              >
                <div style={center}>
                  <img
                    alt=""
                    width="38"
                    src={site + "/images/sandelogo.png"}
                    style={{ display: "block", margin: "0 auto 18px" }}
                  />
                  <p style={label}>February 26–27, 2027</p>
                  <img
                    alt="Sam & Emily"
                    width="420"
                    src={site + "/images/samandemilylogo.png"}
                    style={{
                      display: "block",
                      width: "94%",
                      maxWidth: 420,
                      height: "auto",
                      margin: "15px auto",
                      fontSize: 32,
                    }}
                  />
                  <p style={{ ...title, fontSize: 21 }}>
                    San Miguel de Allende, Mexico
                  </p>
                  <p style={{ margin: "20px auto 16px", maxWidth: 420 }}>
                    We’re so excited to see you! We know it’s a big trip, and it
                    means the world to us that you’re making it.
                  </p>
                  <a
                    href={guide}
                    style={{
                      display: "inline-block",
                      padding: "14px 21px",
                      color: cream,
                      backgroundColor: moss,
                      fontSize: 14,
                      lineHeight: "20px",
                      textDecoration: "none",
                      letterSpacing: "1.6px",
                      textTransform: "uppercase",
                      borderBottom: "3px solid #c4bd3d",
                    }}
                  >
                    Join our WhatsApp
                  </a>
                  <p
                    style={{
                      margin: "12px auto 0",
                      maxWidth: 395,
                      fontSize: 15,
                      lineHeight: "21px",
                    }}
                  >
                    We’ll post shuttle pickups and last-minute changes there.
                    You can always check the{" "}
                    <a href={guide} style={link}>
                      weekend guide
                    </a>
                    , too.
                  </p>
                </div>
                <div style={section}>
                  <p style={label}>Friday · February 26</p>
                  <h2 style={title}>The welcome party</h2>
                  <p style={paragraph}>
                    <strong>Noon–3 PM</strong> · Bring your finest trunks! We’ll
                    have music and Aperol spritzes at the Belmond pool. We’d
                    love to see you, but feel free to explore town instead.
                  </p>
                  <p style={paragraph}>
                    <strong>5 PM</strong> · Meet us at the Belmond in{" "}
                    <a href={fridayBoard} style={link}>
                      all white
                    </a>{" "}
                    for the parade. Wear shoes you can walk in on cobblestones.
                    At <strong>6 PM</strong> we’ll head to the rooftop for
                    drinks and small plates through sunset. Bring a wrap!
                  </p>
                </div>
                <div style={section}>
                  <p style={label}>Saturday · February 27</p>
                  <h2 style={title}>The wedding</h2>
                  <p style={paragraph}>
                    <strong>4:30 PM</strong> · Our ceremony begins at Luna
                    Escondida. Dinner and dancing at 7, after-party at 11. All
                    times are local.
                  </p>
                  <p style={paragraph}>
                    <a style={link} href={saturdayBoard}>
                      Enchanted Garden attire
                    </a>{" "}
                    · Flats or block heels work well on the garden paths.
                  </p>
                </div>
                <div style={section}>
                  <p style={label}>Getting to San Miguel</p>
                  <p style={paragraph}>
                    Call or WhatsApp{" "}
                    <a style={link} href={rides[0].chat}>
                      BajioGo {rides[0].number}
                    </a>{" "}
                    for a shared shuttle or private car, or{" "}
                    <a style={link} href={rides[1].chat}>
                      SMA Ride {rides[1].number}
                    </a>
                    .
                  </p>
                  <p style={paragraph}>
                    Once you’ve booked,{" "}
                    <a style={link} href={guide + "#travel"}>
                      share your flights and hotel privately
                    </a>{" "}
                    so we can connect guests traveling together.
                  </p>
                </div>
                <div style={{ ...section, ...center }}>
                  <p style={{ margin: 0 }}>
                    Questions?{" "}
                    <a style={link} href={site + "/faq"}>
                      Ask Poncho
                    </a>
                    , our wedding mule.
                  </p>
                  <p style={{ ...title, fontSize: 22, marginTop: 20 }}>
                    Bring your dancing shoes!
                  </p>
                  <p style={{ ...label, margin: "10px 0 0" }}>
                    Emily &amp; Sam
                  </p>
                </div>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
