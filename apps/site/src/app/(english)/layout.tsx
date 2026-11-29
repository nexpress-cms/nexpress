import { type ReactNode } from "react";
import { SiteDocument } from "@/components/site-frame";
import { defaultLocale } from "@/lib/locales";
import "../site.css";

export default function EnglishLayout({ children }: { children: ReactNode }) {
  return <SiteDocument locale={defaultLocale}>{children}</SiteDocument>;
}
