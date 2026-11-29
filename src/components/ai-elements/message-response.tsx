"use client";

import { memo, type ComponentProps } from "react";
import { cjk } from "@streamdown/cjk";
import { Streamdown } from "streamdown";
import { cn } from "@/lib/utils";

const plugins = { cjk };

export const MessageResponse = memo(
  ({ className, ...props }: ComponentProps<typeof Streamdown>) => (
    <Streamdown
      className={cn(
        "size-full [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        className
      )}
      plugins={plugins}
      {...props}
    />
  ),
  (before, after) =>
    before.children === after.children && before.isAnimating === after.isAnimating
);

MessageResponse.displayName = "MessageResponse";
