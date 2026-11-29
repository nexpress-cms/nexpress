import { BlogExamplePage, blogExampleMetadata } from "@/components/blog-example-page";
import { blogExampleParams } from "@/lib/blog-example";
import { getLocalizedLocale } from "@/lib/localized-route";

type Props = { params: Promise<{ locale: string; parts: string[] }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return blogExampleParams();
}

export async function generateMetadata({ params }: Props) {
  return blogExampleMetadata(await getLocalizedLocale(params), (await params).parts);
}

export default async function Page({ params }: Props) {
  return <BlogExamplePage locale={await getLocalizedLocale(params)} parts={(await params).parts} />;
}
