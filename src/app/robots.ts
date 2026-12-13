import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const fallback = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000";
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || fallback).replace(/\/$/, "");
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/signup", "/demo", "/store/"],
        disallow: ["/app/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
