import { HomePage } from "@/components/home-page";
import { getLocalizedLocale, type LocalizedParams } from "@/lib/localized-route";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: LocalizedParams }) {
  return pageMetadata(await getLocalizedLocale(params), "home");
}

export default async function Page({ params }: { params: LocalizedParams }) {
  return <HomePage locale={await getLocalizedLocale(params)} />;
}
