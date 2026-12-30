# Nexto source and license
Source: https://github.com/abdulrahman-sde/kairo-ui/tree/78d5d624f3997e5feaa6c7cc6dc93b3622b63c2e/components/templates/nexto
Template: https://www.kairoui.online/template/nexto
The upstream README and official Nexto page explicitly identify the template as MIT licensed. The website footer displays © 2026 kairoui.online. The pinned tree contains no standalone LICENSE file. The following standard MIT text is retained with the upstream attribution. No demonstration logos, portraits, claims or third-party photographs are included.

MIT License

Copyright (c) 2026 kairoui.online (upstream website attribution)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

Fonts: DM Sans and Material Symbols Rounded via upstream font mechanisms. Font/asset licensing review and production CSP acceptance remain release gates.

## Final continuation provenance
- Nexto + Aurora CSS and Lumina workflow source: pinned Kairo UI commit above, MIT; Aurora `components/templates/aurora/globals.css` section glow, Lumina `components/templates/lumina/sections/workflow.tsx` numbered dashed spine. No original demonstration content, third-party video, or photographs copied. Orbit `cobe-globe.tsx` continuously renders WebGL with demo markers; omitted to preserve first paint, motion and performance. Existing static Material public glyph and market links are retained instead.
- DM Sans: SIL Open Font License 1.1, https://github.com/google/fonts/tree/main/ofl/dmsans ; Material Symbols Rounded: Apache 2.0, https://developers.google.com/fonts/docs/material_symbols . Existing logo/favicon/OG assets originate in the owner repository, not template sources; independent rights evidence for legacy media is unavailable. No new portfolio photography is introduced.
- Official security baseline: https://nextjs.org/blog/december-2026-security-release (16.5.2 patched active LTS); npm remediation selected 16.5.3, audit zero in runner. Final HEAD must independently pass audit.


## DR-WEB-PREMIUM-002
The user-supplied visual references inform layout and design direction only. The new ribbon, wing, case-cover and schematic map SVGs are original code-authored illustrations; case covers are explicitly labeled illustrative, not client screenshots or verified deliverables. No new third-party media or library is introduced. The pre-existing portfolio claims and legacy asset permissions are not independently certified by this patch.


## Pricing design adaptation — Velora UI
Source: https://github.com/ColorlibHQ/velora-ui/blob/2db06124f44196264d89354cba1a8013ea151066/src/app/pricing/page.tsx
MIT pricing layout adapted using existing DigiRise React/CSS; no Pro blocks or third-party motion dependency. FinCoPilot pricing-experience.tsx at 94df39b2c531dbf7b4782f3641b14dda5d42aa8e was inspected for mobile plan selector, selected-plan summary and comparison UX only; no FinCo code or payment logic copied.

MIT License

Copyright (c) 2026 Aigars Silkalns

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## SpaceUI pricing card refresh
Inspected FinCoPilot at 4744222fc78b6aa8f93e07ba37fe074b51977b3e, frontend/src/components/spaceui/pricing-experience.tsx, pricing-experience.css, pricing-card.tsx and pricing-tabs.tsx. Reimplemented the presentation pattern with DigiRise-native markup and CSS, without copying FinCoPilot application or billing code. SpaceUI MIT notice retained below. Four plans replace the reference's three; tablet breakpoint intentionally extended to 1150px, plus coarse-pointer devices up to 1200px.

MIT License

Copyright (c) 2026 Space UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Direct SpaceUI source reuse
The four MIT-identified modules pricing-card.tsx, pricing-tabs.tsx, pricing-badge.tsx and pricing-separator.tsx are copied byte-for-byte from S2zxx0zxx/FinCo-pilot at 4744222fc78b6aa8f93e07ba37fe074b51977b3e (frontend/src/components/spaceui/). Their MIT notice appears above and is retained verbatim below. DigiRise uses local compatibility helpers and scoped CSS. FinCo application pricing, checkout and billing logic are not copied. The four direct dependencies and transitive lock entries are pinned to the inspected source versions.

MIT License

Copyright (c) 2026 Space UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


## Odyssey UI Pricing 6 header design reference
- Selected by the site owner: https://21st.dev/@odysseyui/components/components-pricings-pricing-6 (listing identifies MIT).
- Official documentation: https://www.odysseyui.com/docs/components/pricings/pricing-6 ; registry: https://www.odysseyui.com/r/components-pricings-pricing-6.json ; Avatar documentation: https://www.odysseyui.com/docs/components/primitives/avatar .
- The visual pattern is reimplemented in DigiRise-native CSS and markup: inset palette panel, static grain, CSS orb, pill CTA. No upstream component source, example plan data, Motion/Hugeicons dependencies, external media, or checkout logic imported. Original pricing, tenure and plan-selection code retained.
