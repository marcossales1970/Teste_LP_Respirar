import test from "node:test";
import assert from "node:assert/strict";
import { editorialHashtags, publicationCaptionFor } from "./publication-dispatch";

test("adds category hashtags to every editorial caption", () => {
  for (const type of ["alc", "aut", "pro"] as const) {
    const caption = publicationCaptionFor("Texto aprovado", { title: "item", type });
    assert.ok(editorialHashtags(type).every((hashtag) => caption.includes(hashtag)));
  }
});

