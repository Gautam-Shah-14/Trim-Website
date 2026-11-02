import type { Metadata } from "next";
import { Portal } from "@/components/Portal";

export const metadata: Metadata = {
  title: "Owner portal",
  robots: { index: false, follow: false },
};

export default function PortalPage() {
  return <Portal />;
}
