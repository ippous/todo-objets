import { describe, expect, it } from "vitest";
import { acceptsDictation, joinDictated } from "@/lib/dictation-text";

describe("acceptsDictation", () => {
  it("accepte les zones de texte libre", () => {
    expect(acceptsDictation({ tag: "INPUT", type: "" })).toBe(true);
    expect(acceptsDictation({ tag: "INPUT", type: "text" })).toBe(true);
    expect(acceptsDictation({ tag: "INPUT", type: "search" })).toBe(true);
    expect(acceptsDictation({ tag: "TEXTAREA" })).toBe(true);
    expect(acceptsDictation({ tag: "DIV", contentEditable: true })).toBe(true);
  });

  it("refuse les champs à forme imposée ou techniques", () => {
    for (const type of ["number", "date", "time", "url", "email", "password", "checkbox", "file"])
      expect(acceptsDictation({ tag: "INPUT", type })).toBe(false);
    expect(acceptsDictation({ tag: "INPUT", type: "text", inputMode: "decimal" })).toBe(false);
    expect(acceptsDictation({ tag: "INPUT", type: "", inputMode: "url" })).toBe(false);
    expect(acceptsDictation({ tag: "TEXTAREA", spellcheckOff: true })).toBe(false);
  });

  it("refuse les champs inactifs ou exclus", () => {
    expect(acceptsDictation({ tag: "INPUT", readOnly: true })).toBe(false);
    expect(acceptsDictation({ tag: "TEXTAREA", disabled: true })).toBe(false);
    expect(acceptsDictation({ tag: "TEXTAREA", optedOut: true })).toBe(false);
    expect(acceptsDictation({ tag: "DIV" })).toBe(false);
  });
});

describe("joinDictated", () => {
  it("met une majuscule en début de champ ou de phrase", () => {
    expect(joinDictated("", "changer la courroie")).toBe("Changer la courroie");
    expect(joinDictated("Vidange faite.", "reste le filtre")).toBe(" Reste le filtre");
    expect(joinDictated("Vidange faite. ", "reste le filtre")).toBe("Reste le filtre");
  });

  it("ajoute une espace au milieu d'une phrase, sans majuscule", () => {
    expect(joinDictated("Tracteur", "rouge")).toBe(" rouge");
    expect(joinDictated("Tracteur ", "rouge")).toBe("rouge");
    expect(joinDictated("l'", "atelier")).toBe("atelier");
  });

  it("nettoie les espaces et ignore une dictée vide", () => {
    expect(joinDictated("", "  pompe   du  puits ")).toBe("Pompe du puits");
    expect(joinDictated("abc", "   ")).toBe("");
  });
});
