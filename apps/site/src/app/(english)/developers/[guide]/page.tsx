import { GuidePage } from "@/components/guide-page";
import { defaultLocale } from "@/lib/locales";
import { guideFromSlug, guideParams } from "@/lib/localized-route";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ guide: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return guideParams();
}

export async function generateMetadata({ params }: Props) {
  return pageMetadata(defaultLocale, guideFromSlug((await params).guide));
}

export default async function Page({ params }: Props) {
  return <GuidePage locale={defaultLocale} guide={guideFromSlug((await params).guide)} />;
}
