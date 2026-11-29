import Image from "next/image";
import { cn } from "@/lib/utils";

interface KlipLogoProps {
  className?: string;
  width?: number;
  height?: number;
  priority?: boolean;
}

export function KlipLogo({
  className,
  width = 104,
  height = 40,
  priority = true,
}: KlipLogoProps) {
  return (
    <span className={cn("inline-flex items-center select-none", className)}>
      <Image
        src="/images/klip-logo-light.png"
        alt="Klip"
        width={width}
        height={height}
        priority={priority}
        className="block h-8 w-auto dark:hidden"
      />
      <Image
        src="/images/klip-logo-dark.png"
        alt="Klip"
        width={width}
        height={height}
        priority={priority}
        className="hidden h-8 w-auto dark:block"
      />
    </span>
  );
}
