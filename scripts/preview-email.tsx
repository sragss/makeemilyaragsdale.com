import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { writeFileSync } from "node:fs";
import { WeekendEmail, subject } from "../src/components/weekend-email";

const body = renderToStaticMarkup(<WeekendEmail />).replace(
  /<link [^>]*>/g,
  "",
);
const html =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
  subject.replaceAll("&", "&amp;") +
  '</title></head><body style="margin:0;background:#fffaf0">' +
  body +
  "</body></html>";
writeFileSync("exports/wedding-email.html", html);
