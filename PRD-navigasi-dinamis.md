Build a Menu Management system similar to the WordPress Appearance → Menus interface, using the attached screenshot as the primary UI/UX reference.

The feature must be fully functional end-to-end, including menu item creation, hierarchical drag-and-drop ordering, persistence, editing, deletion, and rendering on the public-facing website.

1. Menu Management Layout

Create a two-column menu management interface:

Left column — Add Menu Items

Use an accordion layout similar to WordPress.

Currently support only these menu item types:

Categories
Posts
Custom Links

Each type should be an accordion section.

Example:

Add menu items

┌──────────────────────────────┐
│ Categories                 ▼ │
├──────────────────────────────┤
│ □ Category 1                 │
│ □ Category 2                 │
│ □ Category 3                 │
│                              │
│ [Select All] [Add to Menu]   │
└──────────────────────────────┘

┌──────────────────────────────┐
│ Posts                      ▼ │
└──────────────────────────────┘

┌──────────────────────────────┐
│ Custom Links               ▼ │
└──────────────────────────────┘

For Categories and Posts:

Display available records.
Support checkbox selection.
Support Select All.
Add selected items to the current menu.

For Custom Links:

URL
[https://example.com]

Link Text
[Example]

[Add to Menu]
2. Menu Structure

The right column should behave similarly to the WordPress menu structure editor.

Display:

Menu name
Hierarchical menu tree
Drag-and-drop functionality
Expand/collapse menu items
Edit menu item
Delete menu item

Example:

Menu Structure

Menu Name
[Main Navigation]

┌─────────────────────────────────────┐
│ Home                         Custom  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ About Us                       Page  │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Products                       ▼    │
└─────────────────────────────────────┘
     ├── Product A                Page
     ├── Product B                Page
     └── Product C                Page

┌─────────────────────────────────────┐
│ Contact                        Page  │
└─────────────────────────────────────┘
3. Hierarchical Drag and Drop

This is the most important requirement.

The menu structure must support unlimited parent/child nesting, not just one level.

For example:

Home
Products
    Product A
        Product A - Detail 1
        Product A - Detail 2
    Product B
About
    Company
        History
        Team
Contact

Users must be able to:

Reorder siblings.
Move an item before another item.
Move an item after another item.
Make an item a child of another item.
Move a child back to the root level.
Move an entire subtree together with its children.
Change the parent of an existing item.
Create multiple nesting levels.

The drag-and-drop implementation must maintain a proper hierarchical tree structure.

Do not implement this as a simple flat sortable list with visual indentation only.

The underlying data must correctly represent:

parent_id
sort_order

or an equivalent tree representation.

4. Drag-and-Drop UX

Make the drag-and-drop experience intuitive and visually similar to WordPress.

Requirements:

Show a drag handle.
Show a clear drop indicator.
Visually indicate the potential parent when dragging an item over another item.
Preserve children when moving a parent.
Prevent an item from becoming its own descendant.
Prevent invalid/circular hierarchy.
Allow moving an item between different nesting levels.
Smoothly update indentation during drag.

Example:

Before:

Products
    Product A
    Product B

After dragging Product B under Product A:

Products
    Product A
        Product B
5. Menu Item Data Model

Design the backend/data model so a menu item can represent different sources.

A menu item should contain concepts similar to:

id
menu_id
parent_id
type
object_id
title
url
target
css_class
sort_order
status
created_at
updated_at

type should support at minimum:

category
post
custom_link

For category and post, object_id references the original entity.

For custom_link, the URL is stored directly.

The implementation should make it easy to add additional types in the future, such as:

page
tag
external_link
etc.
6. Menu Persistence

The menu structure must persist to the backend.

When the user changes the hierarchy through drag-and-drop:

Update parent_id.
Update sort_order.
Persist the complete tree correctly.

Do not rely only on frontend state.

When the page is refreshed, the exact same hierarchy must be restored from the database.

Ideally provide a single operation to save the entire menu tree, for example:

PUT /api/menus/{menuId}/items

with a payload representing the complete hierarchy.

Use a database transaction when updating multiple menu items so a failed update does not leave the menu in an inconsistent state.

7. Menu Item Editing

Clicking/expanding the arrow on a menu item should reveal its configuration.

Example:

┌───────────────────────────────────────┐
│ Products                         Page ▼│
├───────────────────────────────────────┤
│ Navigation Label                       │
│ [Products                            ] │
│                                       │
│ URL                                   │
│ [https://example.com/products       ] │
│                                       │
│ CSS Classes                            │
│ [                                    ] │
│                                       │
│ [Save]                    [Remove]     │
└───────────────────────────────────────┘

The user should be able to modify:

Navigation label
URL when applicable
Target
CSS class
Other relevant menu-item properties
8. Public Menu Rendering

Do not stop at the admin/menu-management interface.

The created menu must be usable on the public-facing website.

Create a reusable menu rendering mechanism that takes a menu and renders its hierarchy recursively.

Example database structure:

Main Menu
│
├── Home
├── Products
│   ├── Product A
│   │   ├── Detail A1
│   │   └── Detail A2
│   └── Product B
├── About
│   └── Company
│       ├── History
│       └── Team
└── Contact

9. Public Menu Behavior

Make sure nested menus work correctly on the public website.

Depending on the existing frontend architecture:

Desktop menus should support dropdown/submenus.
Mobile menus should support expandable/collapsible submenus.
Menu links must navigate to the correct URL.
External links must work correctly.
Active menu items should be identifiable.
Empty menus should not cause rendering errors.

Do not hardcode a maximum nesting level.

10. API Requirements

Provide the necessary APIs for:

GET    /api/menus
POST   /api/menus
GET    /api/menus/{id}
PUT    /api/menus/{id}
DELETE /api/menus/{id}

GET    /api/menus/{id}/items
POST   /api/menus/{id}/items
PUT    /api/menus/{id}/items/{itemId}
DELETE /api/menus/{id}/items/{itemId}

PUT    /api/menus/{id}/items/reorder

Adjust the endpoints to match the project's existing API conventions instead of blindly introducing a new convention.

11. Validation

Add proper validation for:

Required menu name.
Required custom-link URL.
Required navigation label.
Valid parent_id.
Parent cannot equal the current item.
Parent cannot be one of the item's descendants.
Menu item must belong to the correct menu.
Menu item order must be valid.
Referenced category/post must exist.
12. Testing

Add tests for the most important scenarios.

At minimum test:

Create menu.
Add category to menu.
Add post to menu.
Add custom link.
Reorder menu items.
Make an item a child of another item.
Move a child back to root.
Create 3+ levels of nesting.
Move a parent together with its children.
Prevent circular hierarchy.
Delete a menu item.
Refresh the admin page and verify the hierarchy is preserved.
Render the same menu on the public website.
Verify nested links work correctly on the public website.

If the project already uses Playwright, add E2E tests for the drag-and-drop behavior and public menu rendering.

13. Important Implementation Rules

Before coding:

Inspect the existing project architecture.
Identify the existing frontend framework and component conventions.
Identify the existing backend/API architecture.
Identify the existing database schema and ORM/query patterns.
Reuse existing authentication, authorization, API response formats, validation, and UI components where possible.
Do not introduce another framework/library if an existing project dependency already provides the required functionality.
Do not break existing menu/navigation functionality.

For drag-and-drop, use the project's existing libraries if available. Otherwise choose a well-maintained solution that supports nested/tree drag-and-drop, not merely flat list sorting.

14. Definition of Done

The feature is considered complete only when:

Admin can create a menu.
Admin can add Categories, Posts, and Custom Links.
Admin can reorder items using drag-and-drop.
Admin can create unlimited parent/child nesting.
Admin can move items between nesting levels.
Parent/child relationships are persisted in the database.
The menu survives page refresh.
Menu items can be edited and deleted.
Invalid/circular hierarchies are prevented.
The menu can be retrieved through the API.
The public website renders the menu recursively.
Nested dropdowns/submenus work on the public website.
Tests cover the critical admin and public-facing behavior.

Use the attached screenshot as the visual reference for the admin menu-management interface, but improve the UX where necessary for modern responsive behavior.

Do not create a mock/prototype only. Implement the complete working feature from database to API to admin UI to public rendering.

Do not model the frontend menu as a permanently flattened array. Maintain a clear tree representation or a reliable flat representation with parentId + order, and provide utility functions to convert between the persisted representation and the UI tree. The same hierarchy model must be shared conceptually between the admin editor and the public renderer.

#Terakhir seperti biasa catat skill dan catatan yang diperlukan di obsidian dikemudian hari bisa dipakai lagi