"use client";

import { useFormReady } from "@/lib/use-form-ready";

import { Assistants } from "../updates/assistants";
import { Poncho } from "@/components/poncho";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Message,
  MessageContent,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import {
  Source,
  Sources,
  SourcesContent,
  SourcesTrigger,
} from "@/components/ai-elements/sources";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { cn } from "@/lib/utils";

const MessageResponse = dynamic(() =>
  import("@/components/ai-elements/message-response").then((mod) => mod.MessageResponse)
);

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
      part.type === "source-url" || part.type === "source-document"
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
          )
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
        prepareSendMessagesRequest: ({ messages, body, id, trigger, messageId }) => ({
          body: { ...body, id, trigger, messageId, messages: messages.slice(-32) },
        }),
      }),
    []
  );

  const {
    messages,
    sendMessage,
    status,
    stop,
    error,
    regenerate,
    clearError,
  } = useChat({ transport, experimental_throttle: 50 });

  const isBusy = status === "submitted" || status === "streaming";
  const hasAsked = messages.length > 0 || isBusy;
  const lastAssistantMessageId = messages.findLast(
    (message) => message.role === "assistant"
  )?.id;
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "end",
    });
  }, [messages, status]);

  const ask = (text: string) => {
    const trimmed = text.trim();

    if (!trimmed || isBusy) {
      return;
    }

    clearError();
    void sendMessage({ text: trimmed });
  };

  const renderPromptInput = (variant: "floating" | "inline") => (
    <PromptInput
      method="post"
      className={cn(
        "overflow-hidden rounded-2xl border border-garden-moss/18 bg-[#3f3e19]/30 shadow-[0_24px_70px_rgba(28,17,9,0.16),0_2px_12px_rgba(28,17,9,0.06)] [&_[data-slot=input-group]]:flex-col [&_[data-slot=input-group]]:items-stretch [&_[data-slot=input-group]]:border-0 [&_[data-slot=input-group]]:bg-transparent [&_[data-slot=input-group]]:shadow-none",
        variant === "floating"
          ? "[&_[data-slot=input-group]]:min-h-[8.75rem]"
          : "[&_[data-slot=input-group]]:min-h-[5.5rem]"
      )}
      onSubmit={({ text }) => ask(text)}
    >
      <PromptInputBody>
        <PromptInputTextarea
          className={cn(
            "font-serif leading-relaxed text-garden-cream placeholder:text-garden-cream/70",
            variant === "floating"
              ? "min-h-20 px-6 pt-6 text-[22px] md:text-[22px]"
              : "min-h-14 px-5 pt-4 text-[18px] md:text-[18px]"
          )}
          aria-label="Question for Poncho"
          disabled={!ready || isBusy}
          placeholder={
            variant === "floating"
              ? "Have a question? Ask Poncho!"
              : "Ask another question..."
          }
        />
      </PromptInputBody>
      <PromptInputFooter
        className={cn(
          "justify-end pt-1",
          variant === "floating"
            ? "px-3 pb-3 sm:px-4 sm:pb-4"
            : "px-2 pb-2 sm:px-3 sm:pb-3"
        )}
      >
        <PromptInputSubmit
          disabled={!ready}
          className={cn(
            "rounded-2xl bg-[#ada736] text-garden-cream shadow-[0_10px_22px_rgba(28,17,9,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#e2d649] hover:shadow-[0_14px_28px_rgba(28,17,9,0.2)] active:translate-y-0 active:scale-95 active:bg-[#e2d649] disabled:opacity-45 [&_svg]:transition-transform hover:[&_svg]:-translate-y-0.5",
            variant === "floating" ? "size-12" : "size-10"
          )}
          onStop={stop}
          status={status}
        />
      </PromptInputFooter>
    </PromptInput>
  );

  return (
    <section
      className="faq-cave-wall relative min-h-[calc(100svh-8rem)]"
      data-route="faq-chat"
      data-asked={hasAsked ? "true" : "false"}
    >
      <div
        aria-live="polite"
        className={cn(
          "relative z-10 mx-auto flex min-h-[calc(100svh-8rem)] w-full max-w-3xl flex-col gap-6 px-4 pt-6 sm:px-6 sm:pt-8",
          hasAsked ? "pb-16 sm:pb-20" : "pb-[30rem] sm:pb-[32rem]"
        )}
        role="log"
      >
        {messages.map((message) => (
          <Message
            key={message.id}
            from={message.role}
            className={cn(
              "max-w-[92%]",
              message.role === "assistant" && "max-w-full"
            )}
          >
            <MessageContent
              className={cn(
                "font-serif text-[18px] leading-relaxed",
                "group-[.is-user]:rounded-none group-[.is-user]:bg-transparent group-[.is-user]:px-0 group-[.is-user]:py-0 group-[.is-user]:text-garden-cream",
                "group-[.is-assistant]:w-full group-[.is-assistant]:text-garden-cream"
              )}
            >
              {message.parts.map((part, index) =>
                part.type === "text" ? (
                  <MessageResponse
                    animated={message.role === "assistant"}
                    caret="block"
                    isAnimating={
                      status === "streaming" &&
                      message.id === lastAssistantMessageId
                    }
                    key={`${message.id}-${index}`}
                    className="max-w-none font-serif text-[18px] leading-relaxed text-garden-cream [&_*]:font-serif [&_a]:text-garden-cream [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-garden-cream/80 [&_li]:leading-relaxed [&_ol]:my-3 [&_p]:leading-relaxed [&_strong]:text-garden-cream [&_ul]:my-3"
                  >
                    {part.text}
                  </MessageResponse>
                ) : null
              )}
              <MessageSources message={message} />
            </MessageContent>
          </Message>
        ))}

        {isBusy && (
          <div key="working" className="flex items-center gap-4 font-serif text-lg text-garden-cream">
            <span className="w-20 shrink-0"><Poncho walking /></span>
            {status === "submitted" && <Shimmer className="font-serif italic" duration={1.4}>
              Poncho is checking the details…
            </Shimmer>}
          </div>
        )}

        {hasAsked && (
          <motion.div
            key="faq-chat-input-inline"
            className="mt-4"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {error && (
              <div className="mb-3 flex items-center justify-between gap-3 rounded-sm bg-garden-terracotta/10 px-3 py-2 font-serif text-[13px] text-garden-cream">
                <span>Poncho couldn’t answer. Please try again.</span>
                <button
                  className="text-garden-cream underline underline-offset-4"
                  onClick={() => {
                    clearError();
                    void regenerate();
                  }}
                  type="button"
                >
                  Retry
                </button>
              </div>
            )}
            {renderPromptInput("inline")}
            <Assistants compact />
          </motion.div>
        )}
        <div ref={bottomRef} />
      </div>

      <AnimatePresence>
        {!hasAsked && (
          <motion.div
            key="faq-chat-input-floating"
            className="pointer-events-none fixed inset-x-0 top-1/2 z-20 -translate-y-1/2 px-3 sm:px-6"
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="pointer-events-auto mx-auto max-h-[calc(100svh-6rem)] w-full max-w-3xl overflow-y-auto px-1 py-4">
              {error && (
                <div className="mb-3 flex items-center justify-between gap-3 rounded-sm bg-garden-terracotta/10 px-3 py-2 font-serif text-[13px] text-garden-ink">
                  <span>Poncho couldn’t answer. Please try again.</span>
                  <button
                    className="text-garden-moss underline underline-offset-4"
                    onClick={() => {
                      clearError();
                      void regenerate();
                    }}
                    type="button"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="mx-auto mb-5 w-24 text-garden-cream sm:w-32"><Poncho /></div>
              {renderPromptInput("floating")}
              <Assistants compact />

              <div className="mt-5 flex items-center justify-between gap-3 px-2">
                <Image
                  src="/images/poweredbymerit.svg"
                  alt="Powered by Merit"
                  width={114}
                  height={14}
                  className="h-3.5 w-auto opacity-80"
                />
                <a
                  href="https://tryponcho.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-inter text-sm leading-none text-garden-cream/75 transition-colors hover:text-[#e2d649]"
                >
                  tryponcho.com
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
