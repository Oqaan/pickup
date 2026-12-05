import { useEffect, useRef, useState } from "react";
import { sendSuggestion } from "../api";
import { issueUrl } from "../issue";

type Props = { query: string; className?: string };

const STATUS = {
  idle: "",
  sent: "Suggestion sent",
  failed: "Couldn't send the suggestion, you can suggest it on GitHub instead",
};

export default function SuggestButton({ query, className = "" }: Props) {
  const [state, setState] = useState<"idle" | "sent" | "failed">(
    "idle",
  );
  const fallbackRef = useRef<HTMLAnchorElement>(null);

  // The button the user clicked is gone by now, so hand its focus to the fallback
  useEffect(() => {
    if (state === "failed" && document.activeElement === document.body) {
      fallbackRef.current?.focus();
    }
  }, [state]);

  return (
    <>
      {state === "failed" ? (
        <a
          ref={fallbackRef}
          href={issueUrl(`Suggest: ${query}`)}
          target="_blank"
          rel="noreferrer"
          className={`${className} text-sumi hover:text-jump-deep`}
        >
          COULDN'T SEND, SUGGEST ON GITHUB →
        </a>
      ) : (
        <button
          type="button"
          aria-disabled={state === "sent"}
          onClick={() => {
            if (state === "sent") return;
            // Shown before the server answers, a failure swaps in the GitHub fallback
            setState("sent");
            sendSuggestion(query).catch(() => setState("failed"));
          }}
          className={`${className} ${state === "sent" ? "text-ash cursor-default" : "text-sumi hover:text-jump-deep cursor-pointer"}`}
        >
          {state === "sent" ? "✓ SUGGESTED" : "SUGGEST IT →"}
        </button>
      )}
      <span role="status" className="sr-only">
        {STATUS[state]}
      </span>
    </>
  );
}
