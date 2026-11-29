"use client";

import * as React from "react";
import { Download, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface QrModalProps {
  shortUrl: string;
  slug: string;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "xs" | "sm" | "lg" | "icon" | "icon-sm" | "icon-xs";
  showText?: boolean;
  label?: string;
  className?: string;
}

const PNG_EXPORT_SIZE = 1024;

function sanitizeFilename(slug: string): string {
  return slug.replace(/[^a-zA-Z0-9_-]/g, "-") || "link";
}

function serializeSvg(svgElement: SVGSVGElement): string {
  const clone = svgElement.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute("xmlns")) {
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  }
  return new XMLSerializer().serializeToString(clone);
}

function triggerDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function QrModal({
  shortUrl,
  slug,
  variant = "outline",
  size = "sm",
  showText = true,
  label = "QR Code",
  className,
}: QrModalProps) {
  const svgRef = React.useRef<SVGSVGElement | null>(null);
  const [isExportingPng, setIsExportingPng] = React.useState(false);

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) {
      toast.error("QR code is not ready yet.");
      return;
    }

    const svgSource = serializeSvg(svgEl);
    const blob = new Blob([svgSource], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, `klip-${sanitizeFilename(slug)}.svg`);
    toast.success("Downloaded QR code as SVG");
  };

  const handleDownloadPng = async () => {
    const svgEl = svgRef.current;
    if (!svgEl) {
      toast.error("QR code is not ready yet.");
      return;
    }

    setIsExportingPng(true);
    try {
      const svgSource = serializeSvg(svgEl);
      const svgBlob = new Blob([svgSource], {
        type: "image/svg+xml;charset=utf-8",
      });
      const svgUrl = URL.createObjectURL(svgBlob);

      try {
        const image = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error("Failed to render SVG image"));
          img.src = svgUrl;
        });

        const canvas = document.createElement("canvas");
        canvas.width = PNG_EXPORT_SIZE;
        canvas.height = PNG_EXPORT_SIZE;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          throw new Error("Canvas 2D context unavailable");
        }

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, PNG_EXPORT_SIZE, PNG_EXPORT_SIZE);
        ctx.drawImage(image, 0, 0, PNG_EXPORT_SIZE, PNG_EXPORT_SIZE);

        const pngBlob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/png")
        );

        if (!pngBlob) {
          throw new Error("Failed to encode PNG");
        }

        triggerDownload(pngBlob, `klip-${sanitizeFilename(slug)}.png`);
        toast.success("Downloaded QR code as PNG");
      } finally {
        URL.revokeObjectURL(svgUrl);
      }
    } catch {
      toast.error("Could not export PNG. Try downloading as SVG instead.");
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant={variant}
            size={size}
            aria-label={showText ? undefined : `Show QR code for /${slug}`}
            className={className}
          />
        }
      >
        <QrCode className="size-3.5" aria-hidden="true" />
        {showText ? <span>{label}</span> : null}
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>QR Code for /{slug}</DialogTitle>
          <DialogDescription className="truncate font-mono text-xs">
            {shortUrl}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center py-2">
          <div className="rounded-xl border border-border bg-white p-4 shadow-xs">
            <QRCodeSVG
              ref={svgRef}
              value={shortUrl}
              size={220}
              level="M"
              marginSize={2}
              bgColor="#ffffff"
              fgColor="#09090b"
              title={`QR code linking to ${shortUrl}`}
            />
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Scan with any phone camera or download in vector or high-resolution
            PNG format.
          </p>
        </div>

        <DialogFooter className="sm:justify-between">
          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadSvg}
              className="flex-1"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download SVG</span>
            </Button>
            <Button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExportingPng}
              className="flex-1"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>{isExportingPng ? "Exporting…" : "Download PNG"}</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
