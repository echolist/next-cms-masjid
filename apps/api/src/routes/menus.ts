import express from "express";
import prisma from "../prisma";
import { z } from "zod";
import { authenticate, authorize, AuthRequest } from "../middleware/auth";

const router = express.Router();

// PRD §5, §17-21 — data model mirrors the MenuItem schema
const menuItemSchema = z.object({
  id: z.string().optional(),
  parentId: z.string().nullable().optional(),
  type: z.enum(["CATEGORY", "POST", "CUSTOM_LINK"]),
  objectId: z.string().optional().nullable(),
  title: z.string().min(1).max(200),
  url: z.string().max(500).optional().nullable(),
  target: z.enum(["SELF", "BLANK"]).optional().default("SELF"),
  cssClass: z.string().max(100).optional().nullable(),
  sortOrder: z.number().int().min(0).optional().default(0),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional().default("ACTIVE"),
});

const createMenuItemSchema = menuItemSchema.extend({ id: z.string().optional() });
const updateMenuItemSchema = menuItemSchema.partial();

function slugify(s: string) {
  return s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/[\s]+/g, "-").replace(/-+/g, "-");
}

// ---------- helpers ----------

// Build a children map for fast traversal
function buildTree(items: { id: string; parentId: string | null; sortOrder: number }[]) {
  const children: Record<string, string[]> = {};
  let rootCount = 0;
  for (const it of items) {
    const p = it.parentId ?? "";
    children[p] = children[p] ?? [];
    children[p].push(it.id);
  }
  return { children, rootIds: children[""] ?? [], count: items.length };
}

// Detect descendants of a node (PRD §11 validation — prevent circular hierarchy)
async function descendantsOf(menuId: string, id: string, prisma: any): Promise<Set<string>> {
  const direct = await prisma.menuItem.findMany({ where: { menuId, parentId: id }, select: { id: true } });
  const set: Set<string> = new Set();
  for (const d of direct) {
    set.add(d.id);
    const sub = await descendantsOf(menuId, d.id, prisma);
    for (const s of sub) set.add(s);
  }
  return set;
}

// ---------- routes ----------

// GET /api/v1/menus — list all menus (public-safe: minimal fields)
router.get("/", async (req, res, next) => {
  try {
    const menus = await prisma.menu.findMany({
      select: { id: true, name: true, slug: true, _count: { select: { items: true } } },
      orderBy: { name: "asc" },
    });
    res.json({ success: true, data: menus });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/menus — create menu (admin)
router.post("/", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = z.object({
      name: z.string().min(1).max(100),
      slug: z.string().min(1).max(100).optional(),
    }).parse(req.body);
    const slug = parsed.slug ?? slugify(parsed.name);
    const menu = await prisma.menu.create({ data: { name: parsed.name, slug } });
    res.status(201).json({ success: true, data: menu });
  } catch (e: any) {
    if (e?.code === "P2002") return res.status(409).json({ success: false, error: { code: "DUPLICATE_SLUG", message: "Menu slug already exists" } });
    next(e);
  }
});

// GET /api/v1/menus/{id} — full menu with items tree (admin)
router.get("/:id", async (req, res, next) => {
  try {
    const menu = await prisma.menu.findUnique({
      where: { id: req.params.id },
      include: { items: true },
    });
    if (!menu) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Menu not found" } });
    res.json({ success: true, data: menu });
  } catch (e) {
    next(e);
  }
});

// PUT /api/v1/menus/{id} — rename
router.put("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = z.object({ name: z.string().min(1).max(100) }).parse(req.body);
    const menu = await prisma.menu.update({ where: { id: req.params.id }, data: { name: parsed.name } });
    res.json({ success: true, data: menu });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/menus/{id}
router.delete("/:id", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    await prisma.menu.delete({ where: { id: req.params.id } }); // cascade items
    res.json({ success: true, message: "Menu deleted" });
  } catch (e) {
    next(e);
  }
});

// GET /api/v1/menus/{id}/items/tree — hierarchical tree.
// Public rendering uses ?status=ACTIVE; admin uses ?status=ALL (defaults to ACTIVE for safety).
router.get("/:id/items/tree", async (req, res, next) => {
  try {
    const menu = await prisma.menu.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!menu) return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });
    const statusFilter = req.query.status === "ALL" || req.query.status === "all"
      ? undefined
      : "ACTIVE";
    const items = await prisma.menuItem.findMany({
      where: { menuId: req.params.id, ...(statusFilter ? { status: statusFilter as any } : {}) },
      orderBy: { sortOrder: "asc" },
    });
    // Build nested tree
    const root: any[] = [];
    const byId: Record<string, any> = {};
    for (const it of items) {
      byId[it.id] = { ...it, children: [] };
    }
    for (const it of items) {
      if (it.parentId && byId[it.parentId]) {
        byId[it.parentId].children.push(byId[it.id]);
      } else {
        root.push(byId[it.id]);
      }
    }
    root.sort((a, b) => a.sortOrder - b.sortOrder);
    res.json({ success: true, data: root });
  } catch (e) {
    next(e);
  }
});

// POST /api/v1/menus/{id}/items — create item
router.post("/:id/items", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const menu = await prisma.menu.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!menu) return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });
    const parsed = createMenuItemSchema.parse(req.body);

    // parent must belong to this menu
    if (parsed.parentId) {
      const parent = await prisma.menuItem.findUnique({ where: { id: parsed.parentId }, select: { id: true, menuId: true } });
      if (!parent || parent.menuId !== req.params.id) {
        return res.status(400).json({ success: false, error: { code: "INVALID_PARENT", message: "Parent not found in this menu" } });
      }
      // prevent circular: cannot move a node under its own descendant
      const desc = await descendantsOf(req.params.id, parsed.parentId, prisma);
      // (self check handled at reorder)

      // validate object reference
      if (parsed.type === "CATEGORY" && parsed.objectId) {
        const cat = await prisma.category.findUnique({ where: { id: parsed.objectId }, select: { id: true } });
        if (!cat) return res.status(400).json({ success: false, error: { code: "INVALID_OBJECT", message: "Category not found" } });
      }
      if (parsed.type === "POST" && parsed.objectId) {
        const post = await prisma.post.findUnique({ where: { id: parsed.objectId }, select: { id: true } });
        if (!post) return res.status(400).json({ success: false, error: { code: "INVALID_OBJECT", message: "Post not found" } });
      }
    }

    // resolve max sortOrder if not provided
    const maxSort = await prisma.menuItem.aggregate({ _max: { sortOrder: true }, where: { menuId: req.params.id, parentId: parsed.parentId ?? null } });
    const sortOrder = parsed.sortOrder ?? (maxSort._max.sortOrder ?? -1) + 1;

    const item = await prisma.menuItem.create({
      data: {
        menuId: req.params.id,
        parentId: parsed.parentId ?? null,
        type: parsed.type,
        objectId: parsed.objectId ?? null,
        title: parsed.title,
        url: parsed.url ?? null,
        target: parsed.target,
        cssClass: parsed.cssClass ?? null,
        sortOrder,
        status: parsed.status ?? "ACTIVE",
      },
    });
    res.status(201).json({ success: true, data: item });
  } catch (e: any) {
    if (e?.code === "P2025") return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });
    next(e);
  }
});

// PUT /api/v1/menus/{id}/items/reorder — full tree (PRD §16 single operation, tx)
// Must be registered BEFORE /:id/items/:itemId so the static "reorder" path isn't
// swallowed by /:itemId param.
const reorderSchema = z.array(z.object({
  id: z.string(),
  parentId: z.union([z.string(), z.null()]).optional(),
  sortOrder: z.number().int().min(0),
}));
router.put("/:id/items/reorder", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const menu = await prisma.menu.findUnique({ where: { id: req.params.id }, select: { id: true } });
    if (!menu) return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });
    const body = reorderSchema.parse(req.body);

    const ids = body.map((b) => b.id);
    const existing = await prisma.menuItem.findMany({ where: { menuId: req.params.id, id: { in: ids } }, select: { id: true, parentId: true } });
    const existingIds = new Set(existing.map((e) => e.id));
    for (const b of body) {
      if (!existingIds.has(b.id)) return res.status(400).json({ success: false, error: { code: "NOT_FOUND", message: `Item ${b.id} not in menu` } });
      if (b.parentId && b.parentId === b.id) return res.status(400).json({ success: false, error: { code: "CYCLIC", message: `Item ${b.id} cannot be its own parent` } });
      if (b.parentId) {
        const newMap: Record<string, string | null> = Object.fromEntries(body.map((b2) => [b2.id, b2.parentId ?? null]));
        let cur: string | null = b.parentId;
        const seen = new Set<string>();
        while (cur) {
          if (cur === b.id) return res.status(400).json({ success: false, error: { code: "CYCLIC", message: "Circular hierarchy" } });
          if (seen.has(cur)) break;
          seen.add(cur);
          cur = newMap[cur] ?? null;
        }
      }
    }

    await prisma.$transaction(async (tx) => {
      for (const b of body) {
        await tx.menuItem.update({
          where: { id: b.id },
          data: { menuId: req.params.id, parentId: b.parentId ?? null, sortOrder: b.sortOrder },
        });
      }
    });

    res.json({ success: true, data: true, message: "Menu reordered" });
  } catch (e: any) {
    if (e instanceof z.ZodError) {
      return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", issues: e.issues } });
    }
    next(e);
  }
});

// PUT /api/v1/menus/{id}/items/{itemId}
router.put("/:id/items/:itemId", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const parsed = updateMenuItemSchema.parse(req.body);
    const item = await prisma.menuItem.findUnique({ where: { id: req.params.itemId }, select: { id: true, menuId: true, parentId: true } });
    if (!item || item.menuId !== req.params.id) return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });

    let parentId = item.parentId;
    if (parsed.parentId !== undefined) {
      if (parsed.parentId === item.id) return res.status(400).json({ success: false, error: { code: "INVALID_PARENT", message: "Cannot set self as parent" } });
      // prevent circular
      if (parsed.parentId) {
        const desc = await descendantsOf(req.params.id, parsed.parentId, prisma);
        if (desc.has(item.id)) return res.status(400).json({ success: false, error: { code: "CYCLIC", message: "Circular hierarchy" } });
        const p = await prisma.menuItem.findUnique({ where: { id: parsed.parentId }, select: { id: true, menuId: true } });
        if (!p || p.menuId !== req.params.id) return res.status(400).json({ success: false, error: { code: "INVALID_PARENT" } });
      }
      parentId = parsed.parentId;
    }

    // validate object refs if changing type/objectId
    if (parsed.type === "CATEGORY" && parsed.objectId) {
      const cat = await prisma.category.findUnique({ where: { id: parsed.objectId }, select: { id: true } });
      if (!cat) return res.status(400).json({ success: false, error: { code: "INVALID_OBJECT" } });
    }
    if (parsed.type === "POST" && parsed.objectId) {
      const post = await prisma.post.findUnique({ where: { id: parsed.objectId }, select: { id: true } });
      if (!post) return res.status(400).json({ success: false, error: { code: "INVALID_OBJECT" } });
    }

    const update: any = { ...parsed, parentId: parentId ?? null };
    if ("parentId" in parsed) update.parentId = parsed.parentId ?? null;

    const updated = await prisma.menuItem.update({
      where: { id: req.params.itemId },
      data: update,
    });
    res.json({ success: true, data: updated });
  } catch (e) {
    next(e);
  }
});

// DELETE /api/v1/menus/{id}/items/{itemId} — removes subtree (cascade)
router.delete("/:id/items/:itemId", authenticate, authorize("SUPER_ADMIN", "ADMIN"), async (req: AuthRequest, res, next) => {
  try {
    const item = await prisma.menuItem.findUnique({ where: { id: req.params.itemId }, select: { id: true, menuId: true } });
    if (!item || item.menuId !== req.params.id) return res.status(404).json({ success: false, error: { code: "NOT_FOUND" } });
    await prisma.menuItem.delete({ where: { id: req.params.itemId } }); // cascade children
    res.json({ success: true, message: "Item deleted" });
  } catch (e) {
    next(e);
  }
});

export default router;
