import { DevelopersPage } from "@/components/developers-page";
import { getLocalizedLocale, type LocalizedParams } from "@/lib/localized-route";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: LocalizedParams }) {
  return pageMetadata(await getLocalizedLocale(params), "developers");
}

export default async function Page({ params }: { params: LocalizedParams }) {
  return <DevelopersPage locale={await getLocalizedLocale(params)} />;
}
