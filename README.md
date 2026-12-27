# DJALKA 3D DESIGN

Android-first construction design editor. Status: initialization; editor and APK not yet installed.

## Requirements
- 2D plans and 3D house editing, dimensions, floors, roofs, openings.
- Facades: clinker, plaster, decorative profiles; yards, paving, fences, gates.
- Interior finishes and furniture catalogs.
- Net surface areas excluding openings, linear quantities, material waste, unit prices and estimates.
- Touch UI in Russian, offline projects, import/export, optional authenticated AI integration.

## Implementation
Evaluate commercially compatible open-source editors before importing. MeWeGo/floorplanner is PolyForm Noncommercial and must not be incorporated for commercial use without permission. Preserve all upstream license notices. Prefer browser/PWA architecture with Android packaging after mobile tests. Do not copy proprietary catalogs without permission.

## Acceptance
Verify real editing, save/reopen, accurate quantity calculations, Android touch and performance, and APK build. Do not claim AI integration until tested.

## Selected upstream
Pascal Editor: https://github.com/pascalorg/editor (MIT code). Use official container for initial deployment, retain upstream notices, audit ASSETS.md separately. WebGPU Android compatibility must be tested. Add facade, yard, fence and quantity tools as plugins. MCP requires authenticated connection; no public secrets. Hosted Pascal Next preview is not included in open-source release.
