import type { Metadata } from "next";
import { NotFoundView } from "@/components/not-found-view";

export const metadata: Metadata = {
  title: "404 — Link Not Found — Klip",
  description: "The requested Klip short link could not be found.",
  robots: { index: false, follow: false },
};

export default function FourOhFourPage() {
  return <NotFoundView />;
}
