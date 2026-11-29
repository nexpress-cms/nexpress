import { DevelopersPage } from "@/components/developers-page";
import { defaultLocale } from "@/lib/locales";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata(defaultLocale, "developers");

export default function Page() {
  return <DevelopersPage locale={defaultLocale} />;
}
