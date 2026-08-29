import { api } from "./api";

// PRD-navigasi-dinamis §8 — tree shape returned by /menus/:id/items/tree
export interface MenuNode {
  id: string;
  menuId: string;
  parentId: string | null;
  type: "CATEGORY" | "POST" | "CUSTOM_LINK";
  objectId?: string | null;
  title: string;
  url?: string | null;
  target: "SELF" | "BLANK";
  cssClass?: string | null;
  sortOrder: number;
  status: "ACTIVE" | "INACTIVE";
  children?: MenuNode[];
}

export interface MenuSummary {
  id: string;
  name: string;
  slug: string;
  _count: { items: number };
}

/**
 * Fetch the "main-navigation" menu as a recursive tree for public rendering.
 * Falls back to [] when the API/menu is unavailable — the header falls back to
 * the legacy static nav (PRD §13 "do not break existing navigation").
 */
export async function getMainMenuTree(): Promise<MenuNode[]> {
  try {
    const menus = await api<MenuSummary[]>("/menus", { next: { revalidate: 15 } });
    const main = menus.find((m) => m.slug === "main-navigation") ?? menus[0];
    if (!main) return [];
    const tree = await api<MenuNode[]>(`/menus/${main.id}/items/tree?status=ACTIVE`, {
      next: { revalidate: 15 },
    });
    return tree;
  } catch {
    return [];
  }
}

/** Flatten a tree (used for CSS vars / active checks if needed) */
export function flattenMenuTree(tree: MenuNode[]): MenuNode[] {
  const out: MenuNode[] = [];
  const walk = (nodes: MenuNode[]) => {
    for (const n of nodes) {
      out.push(n);
      if (n.children?.length) walk(n.children);
    }
  };
  walk(tree);
  return out;
}