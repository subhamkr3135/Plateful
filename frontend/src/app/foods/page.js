import FoodsClientPage from "./FoodsClientPage";

export const metadata = {
  title: "Browse Surplus Food Deals Near You | Plateful",
  description:
    "Save up to 50% on fresh, high-quality surplus meals from local restaurants, cafes, and bakeries. Rescue surprise boxes and discounted near-expiry groceries in your neighborhood.",
  alternates: {
    canonical: "https://theplateful.tech/foods",
  },
  openGraph: {
    title: "Browse Surplus Food Deals Near You | Plateful",
    description:
      "Save up to 50% on fresh surplus meals, surprise boxes, and near-expiry items near you. Rescue delicious local food today.",
    url: "https://theplateful.tech/foods",
    images: [
      {
        url: "https://theplateful.tech/images/og-foods.png",
        width: 1200,
        height: 630,
        alt: "Browse available surplus food on Plateful",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Browse Surplus Food Deals Near You | Plateful",
    description:
      "Rescue surprise boxes and discounted near-expiry food near you. Save up to 50% and reduce food waste.",
    images: ["https://theplateful.tech/images/og-foods.png"],
  },
};

export default function FoodsPage() {
  return <FoodsClientPage />;
}
