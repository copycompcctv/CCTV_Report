# Copy Computer — Design Reference

## Approved desktop edition (29 November 2026)
User approved a distinct Windows desktop visual direction. This desktop-only layer must never change the hosted web UI.

### Visual identity
- Tech Modern / professional technician workstation.
- Deep navy and graphite with electric-blue and cyan gradients.
- Palette: Deep Navy #06111F, Panel #0D1D31, Tech Blue #1688F8, Cyan #12D8E8, text #EAF5FF, muted #91ABC5.
- Restrained cyan glow, thin blue-cyan borders, Segoe UI/Inter typography, consistent icon sizing and spacing.
- Dark mode is the default; Light Mode may be added later.
- Preserve the original Copy Computer logo exactly. Never redraw, recolor, stretch, or crop it.

### Navigation model
1. Login screen.
2. After login, show an application-launcher home screen: large, consistent icon tiles in a grid with short menu names, inspired by a phone home screen but styled for professional Windows software.
3. Clicking a tile opens the actual working page/menu. This is not a web-style analytics dashboard.
4. Each menu/submenu remains its own page; never combine several tools into one long page.
5. Compact account/logout and connection status controls.
6. Individual work pages use desktop-appropriate toolbars, forms, tables, and panels while preserving existing functions.

### Engineering constraints
- Windows 10/11 x64, Tauri, free/open-source toolchain.
- Desktop-only styling is injected into the bundled copy at build time. Do not change hosted web pages.
- Preserve authentication, data, validation, storage, links, and Supabase integrations.
- Native Windows IP scanning must work without the separate Network Bridge.
- Online features still require internet. Do not claim all features work offline unless verified.
- Never call the installer ready until the Windows build succeeds and EXE/MSI artifacts are verified.
