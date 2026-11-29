import { type MetadataRoute } from "next";
import { officialOrigin } from "@/lib/metadata";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const origin = officialOrigin();

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: origin ? new URL("/sitemap.xml", origin).href : undefined,
  };
}
