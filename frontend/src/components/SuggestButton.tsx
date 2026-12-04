import { useState } from "react";
import { sendSuggestion } from "../api";
import { issueUrl } from "../issue";

type Props = { query: string; className?: string };

export default function SuggestButton({ query, className = "" }: Props) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">(
    "idle",
  );

  if (state === "sent") {
    return <span className={`${className} text-ash`}>✓ SUGGESTED</span>;
  }
  if (state === "failed") {
    return (
      <a
        href={issueUrl(`Suggest: ${query}`)}
        target="_blank"
        rel="noreferrer"
        className={`${className} text-sumi hover:text-jump`}
      >
        COULDN'T SEND, SUGGEST ON GITHUB →
      </a>
    );
  }
  return (
    <button
      type="button"
      // Not disabled while sending, a disabled button drops focus and that closes the header dropdown
      onClick={() => {
        if (state === "sending") return;
        setState("sending");
        sendSuggestion(query).then(
          () => setState("sent"),
          () => setState("failed"),
        );
      }}
      className={`${className} text-sumi hover:text-jump cursor-pointer`}
    >
      SUGGEST IT →
    </button>
  );
}
