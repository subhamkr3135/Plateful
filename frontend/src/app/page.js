import HomeClientPage from "./HomeClientPage";

export const metadata = {
  title: "Plateful | Rescue Surplus Food & Reduce Waste",
  description:
    "Save up to 50% on delicious, fresh surplus food from your favorite local restaurants, bakeries, and cafes. Connect with vendors, reduce ecological waste, and save money.",
  alternates: {
    canonical: "https://theplateful.tech",
  },
  openGraph: {
    title: "Plateful | Rescue Surplus Food & Reduce Waste",
    description:
      "Save up to 50% on delicious surplus food from local spots. Connect with vendors, reduce waste, and eat sustainably.",
    url: "https://theplateful.tech",
    siteName: "Plateful",
    images: [
      {
        url: "https://theplateful.tech/images/og-image.png",
        width: 1200,
        height: 630,
        alt: "Plateful - Rescue surplus food near you",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Plateful | Rescue Surplus Food & Reduce Waste",
    description:
      "Save up to 50% on delicious surplus food from local restaurants and cafes. Reduce food waste, save money, and save the planet.",
    images: ["https://theplateful.tech/images/og-image.png"],
  },
};

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://theplateful.tech/#organization",
        "name": "Plateful",
        "url": "https://theplateful.tech",
        "logo": "https://theplateful.tech/images/logo.png",
        "description":
          "Connecting surplus food from restaurants and cafes with hungry people to reduce carbon footprint and retail waste.",
        "sameAs": ["https://github.com/subhamkr3135/Plateful"],
      },
      {
        "@type": "WebSite",
        "@id": "https://theplateful.tech/#website",
        "url": "https://theplateful.tech",
        "name": "Plateful",
        "description": "Save Food, Save Money, Save the Planet",
        "publisher": {
          "@id": "https://theplateful.tech/#organization",
        },
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": "https://theplateful.tech/foods?search={search_term_string}",
          },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeClientPage />
    </>
  );
}
