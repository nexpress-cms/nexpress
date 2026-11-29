import { MessageSquareText, Terminal } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { copy } from "@/lib/copy";
import type { Locale } from "@/lib/locales";

export function AgentHandoff({
  locale,
  prompt,
  label,
}: {
  locale: Locale;
  prompt: string;
  label?: string;
}) {
  const { shared, developers } = copy[locale];
  const heading = label ?? developers.handoff;
  return (
    <aside className="guide-handoff" aria-label={heading}>
      <div className="guide-block-header">
        <span>
          <MessageSquareText aria-hidden="true" />
          {heading}
        </span>
        <CopyButton
          text={prompt}
          label={shared.copyPrompt}
          copied={shared.copied}
          failed={shared.clipboardFailed}
        />
      </div>
      <blockquote>{prompt}</blockquote>
    </aside>
  );
}

export function GuideCommand({
  locale,
  label,
  value,
}: {
  locale: Locale;
  label: string;
  value: string;
}) {
  const { shared } = copy[locale];
  return (
    <figure className="guide-command">
      <figcaption className="guide-block-header">
        <span>
          <Terminal aria-hidden="true" />
          {label}
        </span>
        <CopyButton
          text={value}
          label={shared.copyCommands}
          copied={shared.copied}
          failed={shared.clipboardFailed}
          iconOnly
        />
      </figcaption>
      <pre>
        <code>{value}</code>
      </pre>
    </figure>
  );
}
