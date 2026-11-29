"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RefreshAnalyticsButton() {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();

  const handleRefresh = () => {
    startTransition(() => {
      router.refresh();
    });
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleRefresh}
      disabled={isPending}
      aria-label="Refresh analytics"
    >
      <RefreshCw
        className={cn("size-3.5", isPending && "animate-spin")}
        aria-hidden="true"
      />
      <span>Refresh</span>
    </Button>
  );
}
