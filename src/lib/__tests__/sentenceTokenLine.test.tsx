// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { SentenceTokenLine } from "@/components/inspector/SentenceTokenLine";
import type { SentenceToken } from "@/types/sentence.types";

afterEach(cleanup);

const TOKENS: SentenceToken[] = [
  { surface: "Me", start_char: 0, end_char: 2, canonical_id: null },
  { surface: "encantaba", start_char: 3, end_char: 12, canonical_id: "cid-encantar", user_status: "known" },
  { surface: "extra", start_char: 13, end_char: 18, canonical_id: "cid-extra", user_status: "learning" },
  { surface: "halago", start_char: 19, end_char: 25, canonical_id: "cid-halago", user_status: null },
];

describe("SentenceTokenLine status resolution", () => {
  it("uses server token.user_status when statusMap lacks the word", () => {
    const { getByText } = render(
      <SentenceTokenLine
        sentence="Me encantaba extra halago"
        tokens={TOKENS}
        targetCanonicalId="cid-halago"
        statusMap={{}}
      />
    );
    expect(getByText("encantaba").className).not.toContain("bg-[rgba(99,102,241");
    expect(getByText("extra").className).toContain("bg-[rgba(245,158,11");
    expect(getByText("halago").className).toContain("text-shadow:0_0_8px_rgba(16,185,129");
  });

  it("lets local statusMap override server user_status including explicit clears", () => {
    const { getByText } = render(
      <SentenceTokenLine
        sentence="Me encantaba extra halago"
        tokens={TOKENS}
        targetCanonicalId="cid-halago"
        statusMap={{ "cid-encantar": undefined as any, "cid-extra": "known" }}
      />
    );
    expect(getByText("encantaba").className).toContain("bg-[rgba(99,102,241");
    expect(getByText("extra").className).not.toContain("bg-[rgba(245,158,11");
    expect(getByText("extra").className).not.toContain("bg-[rgba(99,102,241");
  });
});
