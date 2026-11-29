import { HomePage } from "@/components/home-page";
import { defaultLocale } from "@/lib/locales";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(defaultLocale, "home");

export default function Page() {
  return <HomePage locale={defaultLocale} />;
}
