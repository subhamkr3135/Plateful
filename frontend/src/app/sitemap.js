export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://theplateful.tech";

  const routes = ["", "/foods", "/impact", "/login", "/register"].map(
    (route) => ({
      url: `${baseUrl}${route}`,
      lastModified: new Date(),
      changeFrequency: route === "/foods" ? "always" : "weekly",
      priority: route === "" ? 1.0 : route === "/foods" ? 0.9 : 0.8,
    })
  );

  return routes;
}
