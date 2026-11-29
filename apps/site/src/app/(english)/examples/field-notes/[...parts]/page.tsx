import { BlogExamplePage, blogExampleMetadata } from "@/components/blog-example-page";
import { blogExampleParams } from "@/lib/blog-example";
import { defaultLocale } from "@/lib/locales";

type Props = { params: Promise<{ parts: string[] }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return blogExampleParams();
}

export async function generateMetadata({ params }: Props) {
  return blogExampleMetadata(defaultLocale, (await params).parts);
}

export default async function Page({ params }: Props) {
  return <BlogExamplePage locale={defaultLocale} parts={(await params).parts} />;
}
