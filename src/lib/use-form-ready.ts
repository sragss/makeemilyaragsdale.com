"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const ready = () => true;
const loading = () => false;

// The server renders a disabled submit button. Enable it once React has
// attached the form's validation and submission handlers in this browser.
export function useFormReady() {
  return useSyncExternalStore(subscribe, ready, loading);
}
