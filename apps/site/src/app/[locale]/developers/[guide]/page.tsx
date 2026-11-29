import { GuidePage } from "@/components/guide-page";
import { getLocalizedLocale, guideFromSlug, guideParams } from "@/lib/localized-route";
import { pageMetadata } from "@/lib/metadata";

type Props = { params: Promise<{ locale: string; guide: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return guideParams();
}

export async function generateMetadata({ params }: Props) {
  return pageMetadata(await getLocalizedLocale(params), guideFromSlug((await params).guide));
}

export default async function Page({ params }: Props) {
  return (
    <GuidePage
      locale={await getLocalizedLocale(params)}
      guide={guideFromSlug((await params).guide)}
    />
  );
}
