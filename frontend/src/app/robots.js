export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/vendor/", "/profile/", "/orders/"],
    },
    sitemap: "https://theplateful.tech/sitemap.xml",
  };
}
