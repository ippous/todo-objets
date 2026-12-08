"use client";
// Dictée dans toutes les zones de texte libre (noms, descriptions, notes…) :
// quand un champ de ce genre a le focus, un bouton micro apparaît au-dessus de
// son coin droit. Le texte dicté est inséré à la place du curseur, comme s'il
// avait été tapé (annulable par Ctrl+Z, pris en compte par les formulaires).
// Les champs à forme imposée (nombres, dates, adresses, champs techniques en
// spellCheck={false}) n'ont pas de micro ; data-no-dictation l'enlève ailleurs.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Mic } from "lucide-react";
import { useDictation } from "@/lib/voice";
import { acceptsDictation, joinDictated } from "@/lib/dictation-text";

type Field = HTMLInputElement | HTMLTextAreaElement | HTMLElement;
type TiptapDom = HTMLElement & { editor?: { chain(): { focus(): { insertContent(c: unknown): { run(): boolean } } } } };

const SIZE = 32;

/** Zone de saisie qui contient l'élément (le haut de l'éditeur riche pour un paragraphe). */
function fieldOf(el: EventTarget | null): Field | null {
  if (!(el instanceof HTMLElement)) return null;
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return el;
  if (el.isContentEditable) {
    let root: HTMLElement = el;
    while (root.parentElement?.isContentEditable) root = root.parentElement;
    return root;
  }
  return null;
}

function eligible(el: Field): boolean {
  const isInput = el instanceof HTMLInputElement;
  const isArea = el instanceof HTMLTextAreaElement;
  return acceptsDictation({
    tag: el.tagName,
    type: isInput ? el.getAttribute("type") ?? "" : undefined,
    inputMode: el.getAttribute("inputmode") ?? undefined,
    contentEditable: !isInput && !isArea && el.isContentEditable,
    readOnly: (isInput || isArea) && el.readOnly,
    disabled: (isInput || isArea) && el.disabled,
    spellcheckOff: el.getAttribute("spellcheck") === "false",
    optedOut: !!el.closest("[data-no-dictation]"),
  });
}

/** Texte du bloc courant avant le curseur, dans un éditeur riche. */
function textBeforeCaret(root: HTMLElement): string {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !root.contains(sel.anchorNode)) return "";
  const anchor = sel.anchorNode instanceof Element ? sel.anchorNode : sel.anchorNode?.parentElement;
  const block = anchor?.closest("p, li, h1, h2, h3, h4, h5, h6, blockquote, td, th") ?? root;
  const r = document.createRange();
  r.selectNodeContents(root.contains(block) ? block : root);
  r.setEnd(sel.anchorNode!, sel.anchorOffset);
  return r.toString();
}

/** Insère le texte dicté au curseur, comme une saisie au clavier. */
function insertDictated(el: Field, said: string) {
  if (!el.isConnected) return;
  el.focus({ preventScroll: true });
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) {
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const text = joinDictated(el.value.slice(0, start), said);
    if (!text) return;
    // execCommand garde l'historique d'annulation et déclenche les événements de saisie (React compris)
    if (!document.execCommand("insertText", false, text)) {
      el.setRangeText(text, start, end, "end");
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    return;
  }
  const text = joinDictated(textBeforeCaret(el), said);
  if (!text) return;
  const editor = (el as TiptapDom).editor;
  if (editor) editor.chain().focus().insertContent({ type: "text", text }).run();
  else document.execCommand("insertText", false, text);
}

export function FieldDictation() {
  const [field, setField] = useState<Field | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const targetRef = useRef<Field | null>(null); // champ qui recevra le texte
  const btnRef = useRef<HTMLButtonElement | null>(null);

  const dictation = useDictation((said) => {
    if (targetRef.current) insertDictated(targetRef.current, said);
  });
  const { supported, listening } = dictation;
  const listeningRef = useRef(listening);
  useEffect(() => {
    listeningRef.current = listening;
  }, [listening]);

  // Suit le focus : le micro apparaît sur les champs éligibles
  useEffect(() => {
    if (!supported) return;
    const onFocusIn = (e: FocusEvent) => {
      if (e.target === btnRef.current || listeningRef.current) return;
      const f = fieldOf(e.target);
      if (f && eligible(f)) {
        setField(f);
        targetRef.current = f;
      } else setField(null);
    };
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget;
      if (next === btnRef.current || listeningRef.current) return;
      if (fieldOf(next)) return; // focusin s'en charge
      setField(null);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    // Champ déjà actif avant le montage (autoFocus)
    if (document.activeElement && document.activeElement !== document.body)
      onFocusIn({ target: document.activeElement } as unknown as FocusEvent);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, [supported]);

  // Fin de la dictée : le micro disparaît si le champ n'a plus le focus
  useEffect(() => {
    if (listening) return;
    const active = fieldOf(document.activeElement);
    if (!active || !eligible(active)) setField((f) => (f && f === targetRef.current && document.activeElement !== btnRef.current ? null : f));
  }, [listening]);

  // Place le bouton au-dessus du coin droit du champ (à l'intérieur s'il n'y a pas la place)
  const place = useCallback(() => {
    if (!field || !field.isConnected) return setPos(null);
    const r = field.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) return setPos(null);
    const above = r.top - SIZE - 4;
    const top = above >= 4 ? above : r.top + 4;
    const left = Math.max(4, Math.min(r.right - SIZE - (above >= 4 ? 0 : 4), window.innerWidth - SIZE - 4));
    setPos({ top, left });
  }, [field]);

  useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- position mesurée dans le DOM après le rendu
    place();
    if (!field) return;
    const vv = window.visualViewport;
    const ro = new ResizeObserver(place);
    ro.observe(field);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    vv?.addEventListener("resize", place);
    vv?.addEventListener("scroll", place);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
      vv?.removeEventListener("resize", place);
      vv?.removeEventListener("scroll", place);
    };
  }, [field, place]);

  // Échap pendant l'écoute : abandon sans rien insérer
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        dictation.cancel();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [listening, dictation]);

  if (!supported || !field || !pos) return null;
  // Dans une fenêtre modale (<dialog>), le bouton doit être dedans pour rester cliquable
  const host = field.closest("dialog") ?? document.body;

  return createPortal(
    <div data-no-dictation className="pointer-events-none fixed z-[60]" style={{ top: pos.top, left: pos.left }}>
      <button
        ref={btnRef}
        type="button"
        className={`pointer-events-auto grid place-items-center rounded-full border border-line shadow-sm ${
          listening ? "animate-pulse bg-brick text-surface" : "bg-surface text-muted hover:bg-moss-soft hover:text-ink"
        }`}
        style={{ width: SIZE, height: SIZE }}
        aria-label={listening ? "Terminer la dictée" : "Dicter dans ce champ"}
        aria-pressed={listening}
        title={listening ? "J'écoute… (touche pour terminer, Échap pour annuler)" : "Dicter dans ce champ"}
        // Garde le focus et le curseur dans le champ
        onPointerDown={(e) => e.preventDefault()}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (listening) return dictation.stop();
          targetRef.current = field;
          dictation.start();
        }}
      >
        <Mic size={16} aria-hidden />
      </button>
      {(listening || dictation.error) && (
        <div
          role={dictation.error ? "alert" : "status"}
          className={`absolute top-full right-0 mt-1 w-max max-w-[min(20rem,80vw)] rounded-md border border-line px-2 py-1 text-xs shadow-sm ${
            dictation.error && !listening ? "bg-brick-soft text-brick" : "bg-surface text-ink"
          }`}
        >
          {listening ? dictation.interim || "J'écoute…" : dictation.error}
        </div>
      )}
    </div>,
    host,
  );
}
