import ImpactClientPage from "./ImpactClientPage";

export const metadata = {
  title: "Track Carbon Offset & Food Rescue Impact | Plateful",
  description:
    "View Plateful's real-time community impact tracking saved surplus meals, CO2 emission reductions, and recovered revenue for local food businesses. See how every rescued meal helps fight climate change.",
  alternates: {
    canonical: "https://theplateful.tech/impact",
  },
  openGraph: {
    title: "Track Carbon Offset & Food Rescue Impact | Plateful",
    description:
      "See how much food waste we have prevented, how much CO2 emissions we saved, and our collective ecological impact.",
    url: "https://theplateful.tech/impact",
    images: [
      {
        url: "https://theplateful.tech/images/og-impact.png",
        width: 1200,
        height: 630,
        alt: "Plateful Environmental Impact Tracker Dashboard",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Track Carbon Offset & Food Rescue Impact | Plateful",
    description:
      "Real-time food rescue analytics. Join Plateful and see your personal carbon footprint savings add up.",
    images: ["https://theplateful.tech/images/og-impact.png"],
  },
};

export default function ImpactPage() {
  return <ImpactClientPage />;
}
