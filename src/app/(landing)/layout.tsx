import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ScoutIQ — AI Football Intelligence Platform",
  description:
    "Upload match data. Get xG, xT, VAEP, tactical analysis, and AI scouting reports — in seconds. The football analytics platform built for serious analysts.",
  openGraph: {
    title: "ScoutIQ — AI Football Intelligence",
    description: "Upload match data. Get xG, xT, VAEP and AI scouting reports in seconds.",
    type: "website",
  },
};

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
