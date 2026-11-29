"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  value: string;
  label?: string;
  ariaLabel?: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-sm" | "icon-xs";
  className?: string;
  showText?: boolean;
}

export function CopyButton({
  value,
  label = "Copy",
  ariaLabel,
  variant = "outline",
  size = "sm",
  className,
  showText = true,
}: CopyButtonProps) {
  const [status, setStatus] = React.useState<"idle" | "copied" | "failed">("idle");
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
      toast.success("Copied to clipboard", {
        description: value,
      });
    } catch {
      setStatus("failed");
      toast.error("Failed to copy link");
    }

    timerRef.current = setTimeout(() => {
      setStatus("idle");
    }, 2000);
  };

  const buttonText =
    status === "copied" ? "Copied" : status === "failed" ? "Failed" : label;

  return (
    <span className="inline-flex items-center">
      <Button
        type="button"
        variant={variant}
        size={size}
        onClick={handleCopy}
        aria-label={showText ? undefined : (ariaLabel ?? `Copy ${value}`)}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className={cn(
          status === "copied" &&
            "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
          className
        )}
      >
        {status === "copied" ? (
          <Check className="size-3.5" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
        {showText ? <span>{buttonText}</span> : null}
      </Button>
      <span role="status" className="sr-only">
        {status === "copied"
          ? "Copied to clipboard"
          : status === "failed"
            ? "Copy failed"
            : ""}
      </span>
    </span>
  );
}
