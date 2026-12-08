// Règles de la dictée dans les champs de saisie (sans dépendance au navigateur,
// pour pouvoir les tester) : quels champs l'acceptent, et comment coller le
// texte dicté à ce qui est déjà écrit.

/** Description minimale d'un champ, lue sur l'élément du DOM. */
export type FieldInfo = {
  tag: string; // "INPUT", "TEXTAREA" ou autre
  type?: string; // type de l'input ("text" par défaut)
  inputMode?: string;
  contentEditable?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  spellcheckOff?: boolean; // spellcheck="false" : champ technique (clé, formule, modèle…)
  optedOut?: boolean; // data-no-dictation sur le champ ou un parent
};

// Types d'input à texte libre ; les autres (nombre, date, adresse web, e-mail…) ont une forme imposée
const FREE_TEXT_TYPES = new Set(["", "text", "search"]);
// Claviers numériques ou adresses : la dictée n'y a pas de sens
const NO_DICTATION_INPUTMODES = new Set(["numeric", "decimal", "tel", "email", "url"]);

/** Le champ est-il une zone de texte libre où la dictée a du sens ? */
export function acceptsDictation(f: FieldInfo): boolean {
  if (f.optedOut || f.readOnly || f.disabled) return false;
  if (f.inputMode && NO_DICTATION_INPUTMODES.has(f.inputMode)) return false;
  if (f.spellcheckOff) return false;
  if (f.tag === "TEXTAREA") return true;
  if (f.tag === "INPUT") return FREE_TEXT_TYPES.has((f.type ?? "").toLowerCase());
  return !!f.contentEditable;
}

/**
 * Prépare le texte dicté pour l'insérer après `before` (le texte qui précède le curseur) :
 * ajoute une espace s'il le faut, et une majuscule en début de champ ou de phrase.
 */
export function joinDictated(before: string, said: string): string {
  let text = said.trim().replace(/\s+/g, " ");
  if (!text) return "";
  const startOfSentence = before.trim() === "" || /[.!?…]\s*$/.test(before);
  if (startOfSentence) text = text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
  const needsSpace = before !== "" && !/[\s(«'’-]$/.test(before);
  return (needsSpace ? " " : "") + text;
}
