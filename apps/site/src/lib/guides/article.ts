export interface GuideSection {
  id: string;
  title: string;
  paragraphs?: readonly string[];
  steps?: readonly string[];
  code?: { label: string; value: string };
  example?: "build-directions" | "shop-sale";
  prompt?: string;
  check?: string;
  reference?: { label: string; href: string; download?: boolean };
  table?: {
    caption: string;
    headers: readonly string[];
    rows: readonly (readonly [string, ...string[]])[];
  };
}

export interface GuideArticle {
  title: string;
  description: string;
  decisionPaths?: readonly { title: string; body: string; link: string; sectionId: string }[];
  prerequisite: string;
  prompt: string;
  sections: readonly GuideSection[];
}
