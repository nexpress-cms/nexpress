import { repositoryUrl } from "@/lib/links";
import type { Locale } from "@/lib/locales";
import type { GuideSection } from "./article";

const wordpress = `${repositoryUrl}/blob/v0.4.7/docs/wordpress-import-guide.md`;
const translations = `${repositoryUrl}/blob/v0.4.7/docs/i18n.md#13-translation-interchange-xliff--gettext`;

export const editorialGuideSections = {
  en: [
    {
      id: "wordpress",
      title: "Bring an existing WordPress blog",
      prompt:
        "Preview this WordPress export for our NexPress blog. Show me a converted article, the images it refers to and any post types that still need a mapping. Wait for me to review the results before importing.",
      steps: [
        "Export a WXR file from Tools → Export in WordPress. In NexPress Admin, an operator with `admin.manage` opens `/admin/import/wordpress`, selects the file and runs Preview. Give the conversion samples and warnings to your coding agent to identify what needs attention.",
        "Compare a converted article with its original. Check custom post types and media URLs. Preview reads those references without downloading files. Source images must still be reachable at import time. Set up the site's theme separately.",
        "When the mapping and visibility look right, the administrator selects Apply with the same file and options. With jobs enabled and a worker running, NexPress processes the import. A post published publicly in WordPress comes in published and public.",
      ],
      check:
        "Read the completed import report. Open a public article as a visitor and compare its body, image and approved comments with the source.",
      reference: { label: "WordPress import options and supported content", href: wordpress },
    },
    {
      id: "translations",
      title: "Publish a Korean edition of the workshop page",
      prompt:
        "Translate the workshop introduction and meeting instructions in this English catalog into Korean. Keep the field identifiers, links and formatting markers intact, and return the file for our editor.",
      steps: [
        "Enable English and Korean for the site and use a collection with localization enabled. In Settings → Locales, check which collections have missing Korean editions. In Settings → Translations, an editor with `content.publish` exports the English-to-Korean XLIFF or PO catalog.",
        "Give the file to your agent. Once it returns the translation, upload the file and select Preview import. Review the creates, updates and skipped units. If the English meeting instructions changed in the meantime, export the current source and translate those instructions again.",
        "The editor selects Apply translations. NexPress checks the live English source again. A new Korean edition lands as a draft for review and publication. An existing Korean edition is updated in place, so review those changes before applying.",
      ],
      check:
        "Publish the new Korean draft, open the visitor language switcher and compare the meeting instructions in both editions.",
      reference: { label: "Translation files, previews and import rules", href: translations },
    },
  ],
  ko: [
    {
      id: "wordpress",
      title: "기존 WordPress 블로그에서 시작하기",
      prompt:
        "이 WordPress 내보내기 파일을 NexPress로 옮기면 어떻게 달라질지 살펴봐 줘. 변환된 글 한 편과 본문 이미지, 연결할 대상을 정해야 하는 글 유형을 보여줘. 내가 검토한 뒤에 가져올게.",
      steps: [
        "WordPress의 도구 → 내보내기에서 WXR 파일을 받으세요. NexPress Admin에서 `admin.manage` 권한이 있는 관리자가 `/admin/import/wordpress`를 열고 파일을 선택한 뒤 미리보기를 실행합니다. 변환 예시와 경고를 코딩 에이전트에 건네 검토할 항목을 정리하세요.",
        "변환된 글을 원문과 대조하고 사용자 정의 글 유형과 이미지 주소를 확인하세요. 미리보기에서는 미디어의 참조 정보만 읽습니다. 가져올 때는 원본 이미지에 접근할 수 있어야 합니다. 사이트 테마는 별도로 구성하세요.",
        "글 유형과 공개 범위를 확인하면 관리자가 같은 파일과 옵션으로 적용합니다. 작업 큐와 워커가 가동 중이면 NexPress가 가져오기를 처리합니다. WordPress에 공개 발행된 글은 적용 시 NexPress에서도 공개됩니다.",
      ],
      check:
        "완료 보고서를 읽고 비회원으로 글 한 편을 여세요. 본문, 이미지, 승인된 댓글이 원본과 일치하는지 확인하세요.",
      reference: { label: "WordPress 가져오기 옵션과 지원 범위", href: wordpress },
    },
    {
      id: "translations",
      title: "영문 워크숍 안내를 한국어로 발행하기",
      prompt:
        "영문 번역 파일에서 워크숍 소개와 모이는 장소 안내를 한국어로 번역해 줘. 필드 식별자, 링크, 서식 표시는 유지하고 편집자가 검토할 파일로 돌려줘.",
      steps: [
        "사이트에서 영어와 한국어를 활성화하고 다국어 콘텐츠를 지원하는 컬렉션을 사용하세요. 설정 → 언어에서 컬렉션별로 한국어판이 빠진 현황을 확인합니다. `content.publish` 권한이 있는 편집자가 설정 → 번역에서 영어를 원문, 한국어를 대상으로 골라 XLIFF 또는 PO 파일을 받습니다.",
        "파일을 에이전트에게 건네 번역을 맡기세요. 돌려받은 파일을 업로드해 새로 만들 문서, 갱신할 문서, 건너뛸 항목을 미리 봅니다. 번역하는 사이에 영문 장소 안내가 바뀌었다면 최신 원문을 다시 내보내 해당 항목을 번역하세요.",
        "편집자가 번역 적용을 선택하면 NexPress가 현재 영문 원문을 다시 대조합니다. 새 한국어판은 초안으로 생성되어 검토 후 발행할 수 있습니다. 기존 한국어판은 해당 문서에 바로 반영되므로 적용 전에 수정 내역을 확인하세요.",
      ],
      check:
        "새 한국어 초안을 발행한 뒤 방문자 화면에서 언어를 바꿔 보세요. 영어·한국어 페이지의 장소 안내가 서로 맞는지 확인하세요.",
      reference: { label: "번역 파일 형식과 미리보기·가져오기 규칙", href: translations },
    },
  ],
} satisfies Record<Locale, readonly GuideSection[]>;
