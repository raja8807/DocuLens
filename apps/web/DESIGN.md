# DocuLens --- Frontend Design System

This document is the source of truth for DocuLens frontend visual and
interaction design. Apply it consistently across every screen and
feature. Update it when a design decision is explicitly approved.

## 1. Design direction

**Paper-first editorial document workspace.**

DocuLens should feel like a refined digital reading and research
workspace: calm, precise, typography-led, and focused on documents and
their content. It should not look like a generic SaaS dashboard or a
conventional AI chatbot.

Prioritize readability, clear hierarchy, generous whitespace, and useful
document interactions over decoration.

## 2. Color palette

  -----------------------------------------------------------------------
  Role                    Color                   Usage
  ----------------------- ----------------------- -----------------------
  Page background         `#F5F1E8`               Main application canvas

  Main surface            `#FFFDF8`               Workspace surfaces,
                                                  panels, inputs

  Primary text            `#1A1A1A`               Headings, body text,
                                                  primary controls

  Subtle beige accent     `#E8DFC8`               Quiet highlights and
                                                  selected treatments
  -----------------------------------------------------------------------

Use these colors as the baseline. Define semantic tokens for borders,
muted text, hover, focus, success, warning, and error states when
implementing the theme. Keep status colors restrained and accessible. Do
not scatter repeated color literals across components; centralize tokens
in the frontend theme.

## 3. Typography

-   Use **IBM Plex Mono** as the preferred typeface across headings,
    navigation, controls, metadata, and document content.
-   Establish hierarchy through size, weight, spacing, and contrast
    rather than introducing many typefaces.
-   Keep body and document text comfortable to read; do not sacrifice
    legibility to achieve a technical or editorial aesthetic.
-   Use consistent typography tokens for page titles, section headings,
    body text, labels, metadata, and helper text.

## 4. Layout principles

-   Use a persistent or collapsible left sidebar for primary navigation.
-   Keep the main workspace flexible and focused on the current task.
-   Show a contextual citations panel when relevant; it should not
    permanently compete with the main content when there are no
    citations to inspect.
-   Use clear alignment, consistent page gutters, and generous
    whitespace.
-   Separate areas with thin borders and subtle dotted separators where
    appropriate.
-   Use restrained shadows only when they clarify layering.
-   On smaller screens, convert the sidebar and contextual panels into
    accessible drawers or slide-over panels.

## 5. Component styling

Apply a consistent visual language to all reusable UI components:

-   **Buttons:** Clear hierarchy between primary, secondary, and quiet
    actions. Use strong contrast and restrained borders.
-   **Inputs:** Calm surface, clear label, thin border, visible focus
    state, and helpful validation text.
-   **Dialogs and drawers:** Clear title, concise content, obvious
    actions, and accessible focus behavior.
-   **Tables and lists:** Strong alignment, readable metadata, subtle
    row separators, and restrained hover/selected states.
-   **Navigation:** Clear active state without loud fills or decorative
    effects.
-   **Cards and panels:** Use only when they group related content.
    Prefer simple surfaces and borders over elevated dashboard cards.
-   **Status indicators:** Pair color with text or an icon; never rely
    on color alone.

Reusable primitives should follow the existing frontend component
organization and be shared rather than reimplemented.

## 6. Interaction states

Every interactive component must define and consistently implement:

-   Default
-   Hover
-   Focus-visible
-   Active or selected
-   Disabled
-   Loading
-   Error, where applicable

Use subtle, purposeful transitions. Respect reduced-motion preferences.
Destructive actions must be clearly distinguished and confirmed when
appropriate. Do not show success until the operation has actually
succeeded.

## 7. Responsive behavior

-   **Desktop:** Sidebar, flexible main workspace, and optional
    contextual panel.
-   **Tablet:** Preserve content hierarchy while allowing navigation or
    contextual panels to collapse.
-   **Mobile:** Use a navigation drawer and slide-over contextual
    panels. Keep primary actions reachable and document content
    readable.
-   Avoid horizontal overflow. Tables and dense document metadata must
    have a deliberate narrow-screen presentation.

## 8. Visual do's and don'ts

### Do

-   Keep the interface minimal, polished, and typography-led.
-   Use warm paper-like surfaces and restrained contrast.
-   Use thin borders, subtle dotted separators, and generous whitespace.
-   Make document names, page references, citations, and processing
    states easy to scan.
-   Keep layouts consistent across all screens.

### Don't

-   Use gradients or glassmorphism.
-   Add colorful dashboard metric cards or decorative KPI tiles.
-   Use heavy paper textures or visual noise.
-   Overuse shadows, borders, pills, or rounded containers.
-   Make the interface resemble a generic SaaS admin dashboard or
    generic AI chat clone.
-   Add decorative UI that does not help users complete a task.

## 9. Applying this system

-   Read this file before designing or implementing a frontend feature.
-   Treat the approved design decisions here as defaults across all
    screens.
-   A feature may introduce a new pattern only when its user experience
    requires it and the pattern remains consistent with this design
    direction.
-   When a new design decision is approved, update this file so later
    features use the same standard.
