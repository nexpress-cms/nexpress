"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

type CopyButtonProps = {
  text: string;
  label: string;
  copied: string;
  failed: string;
  iconOnly?: boolean;
};

// Browsers can still dispatch a user-initiated copy event on a local HTTP preview.
function copyFromDocument(text: string) {
  let written = false;
  function onCopy(event: ClipboardEvent) {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", text);
    event.preventDefault();
    written = true;
  }
  document.addEventListener("copy", onCopy);
  try {
    return document.execCommand("copy") && written;
  } finally {
    document.removeEventListener("copy", onCopy);
  }
}

export function CopyButton({ text, label, copied, failed, iconOnly = false }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  async function copyText() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setStatus("copied");
      } else {
        setStatus(copyFromDocument(text) ? "copied" : "error");
      }
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="copy-control">
      <button
        className={iconOnly ? "copy-button copy-button-icon" : "copy-button"}
        type="button"
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
        onClick={() => void copyText()}
      >
        {status === "copied" ? (
          <Check className="copy-check" aria-hidden="true" />
        ) : (
          <Copy aria-hidden="true" />
        )}
        {!iconOnly && (status === "copied" ? copied : label)}
      </button>
      <span role="status" className={status === "error" ? "copy-error" : "sr-only"}>
        {status === "copied" ? copied : status === "error" ? failed : ""}
      </span>
    </div>
  );
}
