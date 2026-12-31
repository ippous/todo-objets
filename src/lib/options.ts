import type { ObjectRow } from "@/db/schema";
import { buildForest, flatten, subtreeIds } from "./tree";

/**
 * Objet proposé dans une liste : `label` indenté selon la profondeur (pour un <select>),
 * `name` seul et `path` complet (« Moulin › Grange › Cuisine ») pour la recherche.
 */
export type ObjectOption = { id: string; label: string; depth: number; name: string; path: string };

/** Options d'objets dans l'ordre de l'arbre, indentées selon la profondeur. */
export function objectOptions(objs: ObjectRow[], exclude?: string): ObjectOption[] {
  const excluded = exclude ? subtreeIds(objs, exclude) : new Set<string>();
  const trail: string[] = [];
  return flatten(buildForest(objs))
    .map((n) => {
      trail.length = n.depth;
      trail.push(n.name);
      return {
        id: n.id,
        depth: n.depth,
        name: n.name,
        path: trail.join(" › "),
        label: `${"   ".repeat(n.depth)}${n.depth ? "└ " : ""}${n.name}`,
      };
    })
    .filter((o) => !excluded.has(o.id));
}
