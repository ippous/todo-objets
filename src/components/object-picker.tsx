"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { ObjectOption } from "@/lib/options";

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * Choix de l'objet d'une tâche : champ de recherche (nom ou chemin dans l'arbre)
 * avec la liste des objets ; sans recherche, tout l'arbre est proposé.
 * Envoie l'identifiant choisi dans un champ caché `name`.
 */
export function ObjectPicker({
  name,
  label,
  objects,
  defaultValue,
  required,
}: {
  name: string;
  label: string;
  objects: ObjectOption[];
  defaultValue?: string;
  required?: boolean;
}) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState(defaultValue ?? "");
  const selected = objects.find((o) => o.id === selectedId);
  // null : pas de recherche en cours, le champ montre l'objet choisi
  const [q, setQ] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const query = q?.trim() ?? "";
  const matches = useMemo(() => {
    if (!query) return objects;
    const words = fold(query).split(/\s+/).filter(Boolean);
    return objects.filter((o) => {
      const path = fold(o.path);
      return words.every((w) => path.includes(w));
    });
  }, [objects, query]);

  // Champ obligatoire : le navigateur bloque l'envoi tant qu'aucun objet n'est choisi
  useEffect(() => {
    inputRef.current?.setCustomValidity(required && !selected ? "Choisis un objet dans la liste." : "");
  }, [required, selected]);

  // Ferme la liste quand on clique ailleurs
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQ(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  // Garde l'option active visible pendant la navigation au clavier
  useEffect(() => {
    if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  const pick = (o: ObjectOption) => {
    setSelectedId(o.id);
    setQ(null);
    setOpen(false);
  };

  const openList = () => {
    setOpen(true);
    const i = selected ? objects.indexOf(selected) : 0;
    setActive(q === null && i >= 0 ? i : 0);
  };

  const highlight = query ? fold(query).split(/\s+/).filter(Boolean) : [];

  return (
    <div ref={boxRef} className="field">
      <label htmlFor={`${listId}-input`}>{label}</label>
      <input type="hidden" name={name} value={selected?.id ?? ""} />
      <div className="relative">
        <input
          ref={inputRef}
          id={`${listId}-input`}
          className="input w-full"
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches.length ? `${listId}-${active}` : undefined}
          placeholder="Rechercher ou choisir dans l'arbre…"
          autoComplete="off"
          value={q ?? selected?.path ?? ""}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onFocus={(e) => {
            e.currentTarget.select();
            openList();
          }}
          onClick={() => !open && openList()}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              if (!open) return openList();
              if (!matches.length) return;
              const step = e.key === "ArrowDown" ? 1 : matches.length - 1;
              setActive((a) => (a + step) % matches.length);
            } else if (e.key === "Enter") {
              if (!open) return;
              e.preventDefault();
              const o = matches[Math.min(active, matches.length - 1)];
              if (o) pick(o);
            } else if (e.key === "Escape") {
              if (open || q !== null) e.preventDefault();
              setOpen(false);
              setQ(null);
            } else if (e.key === "Tab") {
              setOpen(false);
              setQ(null);
            }
          }}
        />
        {open && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Objets"
            className="absolute z-20 mt-1 grid max-h-72 w-full overflow-auto rounded-lg border border-line bg-surface py-1 text-sm shadow-lg"
          >
            {matches.length === 0 && <li className="px-3 py-1.5 text-muted">Aucun objet ne correspond à « {query} ».</li>}
            {matches.map((o, i) => (
              <li key={o.id} id={`${listId}-${i}`} role="option" aria-selected={o.id === selectedId}>
                <button
                  type="button"
                  tabIndex={-1}
                  className={`grid w-full px-3 py-1.5 text-left ${i === active ? "bg-moss-soft" : "hover:bg-paper"}`}
                  style={query ? undefined : { paddingLeft: `${0.75 + o.depth * 1.25}rem` }}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o)}
                >
                  <span className={o.id === selectedId ? "font-bold" : undefined}>
                    {query ? mark(o.name, highlight) : o.name}
                  </span>
                  {query && o.depth > 0 && (
                    <span className="text-muted">{o.path.slice(0, o.path.length - o.name.length - 3)}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Met en gras les mots cherchés dans le nom (comparaison sans accents ni casse). */
function mark(text: string, words: string[]) {
  const folded = fold(text);
  const hit = new Array<boolean>(text.length).fill(false);
  for (const w of words) {
    for (let i = folded.indexOf(w); i >= 0; i = folded.indexOf(w, i + 1)) hit.fill(true, i, i + w.length);
  }
  const parts: React.ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    let j = i;
    while (j < text.length && hit[j] === hit[i]) j++;
    parts.push(hit[i] ? <strong key={i}>{text.slice(i, j)}</strong> : text.slice(i, j));
    i = j;
  }
  return parts;
}
