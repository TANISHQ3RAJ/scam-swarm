---
name: Cyber-Sentinel Core
colors:
  surface: '#10141a'
  surface-dim: '#10141a'
  surface-bright: '#353940'
  surface-container-lowest: '#0a0e14'
  surface-container-low: '#181c22'
  surface-container: '#1c2026'
  surface-container-high: '#262a31'
  surface-container-highest: '#31353c'
  on-surface: '#dfe2eb'
  on-surface-variant: '#b9caca'
  inverse-surface: '#dfe2eb'
  inverse-on-surface: '#2d3137'
  outline: '#849495'
  outline-variant: '#3a494a'
  surface-tint: '#00dce5'
  primary: '#e9feff'
  on-primary: '#003739'
  primary-container: '#00f5ff'
  on-primary-container: '#006c71'
  inverse-primary: '#00696e'
  secondary: '#ddb7ff'
  on-secondary: '#490080'
  secondary-container: '#6f00be'
  on-secondary-container: '#d6a9ff'
  tertiary: '#fff9f8'
  on-tertiary: '#68001a'
  tertiary-container: '#ffd3d4'
  on-tertiary-container: '#c40039'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#63f7ff'
  primary-fixed-dim: '#00dce5'
  on-primary-fixed: '#002021'
  on-primary-fixed-variant: '#004f53'
  secondary-fixed: '#f0dbff'
  secondary-fixed-dim: '#ddb7ff'
  on-secondary-fixed: '#2c0051'
  on-secondary-fixed-variant: '#6900b3'
  tertiary-fixed: '#ffdada'
  tertiary-fixed-dim: '#ffb3b6'
  on-tertiary-fixed: '#40000c'
  on-tertiary-fixed-variant: '#920028'
  background: '#10141a'
  on-background: '#dfe2eb'
  surface-variant: '#31353c'
typography:
  display-lg:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
  headline-sm:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-md:
    fontFamily: Sora
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  data-mono:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0.05em
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
  panel-gap: 12px
---

## Brand & Style

The design system establishes a high-fidelity, futuristic atmosphere tailored for cybersecurity professionals. The aesthetic combines the raw, technical efficiency of a hacker terminal with the polished, data-rich interface of a premium SaaS command center. 

The visual narrative is defined by "The Grid"—a concept of absolute order in a chaotic digital landscape. It utilizes a **Glassmorphism** approach, where surfaces appear as layers of suspended obsidian glass. Depth is communicated through luminosity rather than traditional shadows, using glowing borders and inner-glows to define interactive volumes. The emotional response is one of authority, precision, and urgent vigilance.

## Colors

The palette is anchored in a near-black "Void" (#0A0E14) to maximize contrast and reduce eye strain during long monitoring sessions. 

- **Electric Cyan (Primary):** Used for active data streams, secure states, and primary navigation elements.
- **Violet-Magenta (Secondary):** Used for encrypted pathways, AI-driven insights, and secondary interactive layers.
- **Danger-Red (High-Risk):** Reserved strictly for critical threats, scam detection, and destructive actions.
- **Surface Neutrals:** Use varying opacities of the primary and secondary colors over the base background to create glass panels.

## Typography

Typography functions as a tool for rapid data ingestion. 

- **Headings (Space Grotesk):** Geometric and futuristic. Large displays should utilize tighter letter spacing to create a sense of concentrated power.
- **Interface Text (Sora):** Used for descriptions and tooltips, providing high legibility against dark backgrounds.
- **Technical Data (JetBrains Mono):** Every piece of raw data, scam score, terminal log, or timestamp must be rendered in monospace to ensure column alignment and a "live-code" feel.

## Layout & Spacing

This design system employs a **12-column fluid grid** with strict adherence to a 4px baseline rhythm. 

- **Panels:** All content is housed within modular glass panels. Panels should maintain a consistent 12px gap to allow the background "Void" to act as a structural separator.
- **Margins:** Desktop layouts require wide 40px margins to frame the "Command Center" view. Mobile layouts collapse to 16px margins with vertically stacked panels.
- **Density:** High information density is encouraged. Use internal panel padding of 16px or 24px to keep data compact but readable.

## Elevation & Depth

Depth is achieved through **Luminous Layering** rather than shadows.

- **Level 1 (Base):** The #0A0E14 background.
- **Level 2 (Panels):** Background blur (20px) with a semi-transparent fill (`rgba(18, 24, 32, 0.8)`). 
- **Edges:** Each panel must have a 1px solid border. The border should use a linear gradient: `Primary-Cyan` to `Secondary-Violet` at a 45-degree angle, with opacity at 30%.
- **Inner Glow:** Use a subtle 2px inner-shadow (inset) with the Primary-Cyan color at 10% opacity to "lift" the glass surface.

## Shapes

The shape language is "Technical-Soft." While the atmosphere is sharp and precise, 0.25rem (4px) corner radii are applied to all panels and buttons to prevent the UI from feeling dated or overly aggressive. 

- **Standard Elements:** 4px radius.
- **Status Badges:** 2px radius (near-sharp).
- **Interactive Nodes:** Hexagonal or octagonal clipping can be used for decorative data-visualizations to reinforce the futuristic theme.

## Components

- **Glowing Buttons:** Primary buttons feature a solid Cyan fill with a matching 10px outer glow (drop-shadow) at 40% opacity. Text must be black (#000000) for maximum contrast on the glowing surface.
- **Terminal Inputs:** Input fields are transparent with only a bottom border (2px Cyan). The cursor should be a blinking block `_` consistent with terminal interfaces.
- **Risk Badges:** Small, high-contrast labels. High-risk badges use the Danger-Red color with a "Pulse" animation to draw immediate attention.
- **Pipeline Nodes:** Visual representations of scam data flow. Use 1px dotted lines to connect cards, with "data packets" (small Cyan squares) animating along the paths.
- **Glass Cards:** Used for individual scan results. Must include a header section with a monospace ID tag (e.g., `SCAN_ID: 0x442B`).