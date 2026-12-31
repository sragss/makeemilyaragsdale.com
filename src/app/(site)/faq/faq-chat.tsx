"use client";

import { useFormReady } from "@/lib/use-form-ready";

import { Assistants } from "../updates/assistants";
import { Poncho } from "@/components/poncho";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown, ArrowUp, Square } from "lucide-react";
import { useStickToBottom } from "use-stick-to-bottom";
import { MessageResponse } from "@/components/ai-elements/message-response";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources";
type SourcePart = Extract<
  UIMessage["parts"][number],
  { type: "source-url" | "source-document" }
>;

function sourceLabel(part: SourcePart) {
  if (part.type === "source-document") {
    return part.title ?? "Document";
  }

  if (part.title) {
    return part.title;
  }

  try {
    return new URL(part.url).hostname.replace(/^www\./, "");
  } catch {
    return part.url;
  }
}

function MessageSources({ message }: { message: UIMessage }) {
  const sources = message.parts.filter(
    (part): part is SourcePart =>
      part.type === "source-url" || part.type === "source-document",
  );

  if (sources.length === 0) {
    return null;
  }

  return (
    <Sources className="mt-3 font-serif text-[13px] text-garden-cream/70">
      <SourcesTrigger
        count={sources.length}
        className="italic text-garden-cream/80 transition-colors hover:text-garden-cream"
      />
      <SourcesContent className="max-w-full">
        {sources.map((part) =>
          part.type === "source-url" ? (
            <Source
              key={part.sourceId}
              href={part.url}
              title={sourceLabel(part)}
              className="max-w-full px-0 py-1 text-garden-cream underline underline-offset-4 transition-colors hover:text-garden-cream/80"
            />
          ) : (
            <span key={part.sourceId} className="py-1 text-garden-cream">
              {sourceLabel(part)}
            </span>
          ),
        )}
      </SourcesContent>
    </Sources>
  );
}

export function FAQChat() {
  const ready = useFormReady();
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({
          messages,
          body,
          id,
          trigger,
          messageId,
        }) => ({
          body: {
            ...body,
            id,
            trigger,
            messageId,
            messages: messages.slice(-32),
          },
        }),
      }),
    [],
  );

  const { messages, sendMessage, status, stop, error, regenerate, clearError } =
    useChat({ transport, experimental_throttle: 32 });

  const isBusy = status === "submitted" || status === "streaming";
  const hasAsked = messages.length > 0 || isBusy;
  const reduced = useReducedMotion();
  const { scrollRef, contentRef, scrollToBottom, isAtBottom } =
    useStickToBottom({
      initial: "instant",
      resize: reduced ? "instant" : "smooth",
    });
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLTextAreaElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mirror = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Measure a separate line box so typing never collapses the focused field.
    const field = input.current!;
    const size = new ResizeObserver(([entry]) => {
      field.style.height = entry.contentRect.height + 16 + "px";
    });
    size.observe(mirror.current!);
    const viewport = window.visualViewport;
    const container = stage.current!;
    function fitKeyboard() {
      if (!viewport || viewport.scale !== 1) return;
      const keyboard = window.innerHeight - viewport.height > 100;
      if (keyboard)
        container.style.setProperty("--screen", viewport.height + "px");
      else container.style.removeProperty("--screen");
      container.toggleAttribute("data-keyboard", keyboard);
    }
    fitKeyboard();
    viewport?.addEventListener("resize", fitKeyboard);
    return () => {
      viewport?.removeEventListener("resize", fitKeyboard);
      size.disconnect();
    };
  }, []);

  const last = messages.at(-1);
  const thinking =
    isBusy &&
    (last?.role !== "assistant" ||
      !last.parts.some((p) => p.type === "text" && p.text.trim()));

  function ask() {
    const text = draft.trim();
    if (!ready || !text || isBusy) return;
    clearError();
    setDraft("");
    void sendMessage({ text });
    if (hasAsked)
      void scrollToBottom({ animation: reduced ? "instant" : "smooth" });
  }

  return (
    <section
      data-route="faq-chat"
      data-asked={hasAsked}
      className="faq-cave-wall text-garden-cream"
    >
      <div
        ref={stage}
        className="poncho-stage mx-auto w-full max-w-3xl px-3 sm:px-6"
      >
        <div aria-hidden="true" className="poncho-space" />
        <div className="poncho-host mx-auto shrink-0">
          <Poncho walking={isBusy} />
        </div>
        <div className="poncho-thread relative min-h-0" inert={!hasAsked}>
          <div
            ref={scrollRef}
            role="log"
            aria-label="Conversation with Poncho"
            aria-live="polite"
            aria-busy={isBusy}
            tabIndex={0}
            data-lenis-prevent
            className="h-full overflow-y-auto overscroll-contain rounded-lg px-2 outline-none focus-visible:ring-1 focus-visible:ring-garden-cream/60 [overflow-anchor:none]"
          >
            <div
              ref={contentRef}
              className="relative flex flex-col gap-5 py-4 font-serif text-[20px] font-medium leading-[1.5] text-[#fff5d8] sm:text-[21px] [overflow-wrap:anywhere]"
            >
              {messages.map((message) =>
                message.role === "user" ? (
                  <p
                    key={message.id}
                    className="poncho-bubble ml-auto max-w-[88%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-[#3f3e19]/30 px-4 py-2"
                  >
                    {message.parts
                      .map((p) => (p.type === "text" ? p.text : ""))
                      .join("")}
                  </p>
                ) : (
                  <div key={message.id} className="poncho-answer empty:hidden">
                    {message.parts.map((part, i) =>
                      part.type === "text" && part.text ? (
                        <MessageResponse
                          key={i}
                          animated={
                            reduced
                              ? false
                              : {
                                  animation: "fadeIn",
                                  duration: 140,
                                  sep: "word",
                                }
                          }
                          isAnimating={
                            status === "streaming" && last?.id === message.id
                          }
                          className="h-auto max-w-none text-inherit [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-[#e2d649] [&_ol]:my-3 [&_ul]:my-3"
                        >
                          {part.text}
                        </MessageResponse>
                      ) : null,
                    )}
                    <MessageSources message={message} />
                  </div>
                ),
              )}
              <AnimatePresence mode="popLayout">
                {thinking && (
                  <motion.p
                    key="thinking"
                    className="poncho-thinking italic"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.14 }}
                  >
                    Poncho is checking the details…
                  </motion.p>
                )}
              </AnimatePresence>
              {error && (
                <div
                  role="alert"
                  className="poncho-bubble flex items-center justify-between gap-3"
                >
                  Poncho couldn’t answer this time.
                  <button
                    type="button"
                    className="underline underline-offset-4 transition-colors hover:text-[#e2d649]"
                    onClick={() => {
                      clearError();
                      void regenerate();
                    }}
                  >
                    Retry
                  </button>
                </div>
              )}
            </div>
          </div>
          <button
            disabled={isAtBottom || !hasAsked}
            aria-hidden={isAtBottom || !hasAsked}
            type="button"
            aria-label="Jump to latest message"
            onClick={() =>
              void scrollToBottom({
                animation: reduced ? "instant" : "smooth",
              })
            }
            className="poncho-latest absolute bottom-2 left-1/2 grid size-10 -translate-x-1/2 place-items-center rounded-full bg-garden-moss text-garden-cream shadow-md hover:text-[#e2d649]"
          >
            <ArrowDown size={18} />
          </button>
        </div>
        <div className="shrink-0 pt-3">
          <form
            method="post"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
            className="poncho-form flex items-end gap-2 rounded-2xl border border-garden-moss/20 bg-[#3f3e19]/35 p-3 shadow-[0_12px_36px_rgba(28,17,9,.13)] transition-colors focus-within:border-garden-cream/60"
          >
            <div className="relative min-w-0 flex-1 overflow-clip font-serif text-xl leading-7">
              <div
                aria-hidden="true"
                ref={mirror}
                className="invisible absolute inset-x-2 top-0 whitespace-pre-wrap [overflow-wrap:anywhere]"
              >
                {draft + "\u200b"}
              </div>
              <textarea
                ref={input}
                rows={1}
                disabled={!ready}
                value={draft}
                aria-label="Question for Poncho"
                placeholder={
                  hasAsked
                    ? "Ask another question…"
                    : "Have a question? Ask Poncho!"
                }
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key !== "Enter" ||
                    e.shiftKey ||
                    e.nativeEvent.isComposing
                  )
                    return;
                  e.preventDefault();
                  ask();
                }}
                className="poncho-question block w-full resize-none bg-transparent px-2 py-2 outline-none placeholder:text-garden-cream/85"
                data-lenis-prevent
                maxLength={8000}
              />
            </div>
            <button
              data-busy={isBusy}
              type={isBusy ? "button" : "submit"}
              aria-label={isBusy ? "Stop" : "Submit"}
              disabled={!ready || (!isBusy && !draft.trim())}
              onClick={(e) => {
                if (isBusy) {
                  e.preventDefault();
                  void stop();
                } else input.current?.focus({ preventScroll: true });
              }}
              className="poncho-send relative grid size-11 shrink-0 place-items-center rounded-xl bg-[#d2cf53] text-[#3f3e19] transition-colors hover:bg-[#e2d649] focus-visible:outline-2 focus-visible:outline-garden-cream disabled:opacity-65"
            >
              <Square aria-hidden="true" size={15} fill="currentColor" />
              <ArrowUp aria-hidden="true" size={21} />
            </button>
          </form>
          <div className="poncho-tools mt-2 flex items-center justify-center sm:justify-between">
            <Image
              src="/images/poweredbymerit.svg"
              alt="Powered by Merit"
              width={114}
              height={14}
              className="hidden w-28 opacity-75 sm:block"
            />
            <Assistants compact />
            <a
              href="https://tryponcho.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden w-28 text-right font-inter text-sm text-garden-cream/75 hover:text-[#e2d649] sm:block"
            >
              tryponcho.com
            </a>
          </div>
        </div>
        <div aria-hidden="true" className="poncho-space" />
      </div>
    </section>
  );
}
