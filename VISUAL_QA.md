# Downtown Brampton | Phase 0 technical review

**Status — below the requested realism target.** No production acceptance or Phase 1 approval is recorded. Open [the ten-image gallery](review.html) or [walk the district](http://localhost:3219/?view=2). The imagery was captured from the WebGL runtime in Chrome. H hides only the interface. No background concept painting or post-capture enhancement is used. Some storefronts include generated window imagery as a surface texture.

## Runtime evidence

| Camera | Evidence |
|---|---|
| 1 | [Four Corners in daylight](artifacts/visual-qa/queen-day-1.jpg) |
| 2 | [Main Street North at eye level](artifacts/visual-qa/queen-day-2.jpg) |
| 3 | [Queen Street East](artifacts/visual-qa/queen-day-3.jpg) |
| 4 | [Retail frontage](artifacts/visual-qa/queen-day-4.jpg) |
| 5 | [Residential frontage](artifacts/visual-qa/queen-day-5.jpg) |
| 6 | [Crossing and signal arms](artifacts/visual-qa/queen-day-6.jpg) |
| 7 | [District overview](artifacts/visual-qa/queen-day-7.jpg) |
| 8 | [Tree and shop materials](artifacts/visual-qa/queen-day-8.jpg) |
| 9 | [Parked vehicles](artifacts/visual-qa/queen-day-9.jpg) |
| 0 | [Garden Square free camera](artifacts/visual-qa/queen-day-10.jpg) |

## Assessment

Weights are from the brief. The evidence does not support a verified numerical rating of 85 or a claim of photographic fidelity.

| Category | Weight | Findings |
|---|---:|---|
| Architecture | 20 | Views 3–5 show distinct shop bays, masonry trim, roofs and porch geometry. Repetitive residential windows and simplified corner institutions remain conspicuous. |
| Materials | 20 | Views 2, 4 and 8 show scanned paving, asphalt and bark. Window parallax is absent and lettering softens at close range. |
| Lighting | 20 | Views 1, 2 and 9 show daylight, tree shadows and vehicle grounding. Ambient illumination is too uniform in recesses. Reflected storefront details are partly baked into the texture. |
| Geography | 15 | Views 3 and 7 show the actual street orientation and block pattern. Heights, planted areas, lot depths at the custom frontage and road widths are approximated. |
| Environmental detail | 15 | Views 6 and 10 show the shelter, signage and benches. Urban equipment, trees and roof clutter are sparse away from Main. |
| Performance | 10 | [Measured samples](PERFORMANCE_REPORT.md) range from 47.0 to 60.1 FPS on fixed views. A separate eight-second walk averaged 52.6 FPS. |

## Verification history

The initial render showed repetitive windows, limited tree coverage, plain residential entrances, weak close-up paving and a visible outer ground edge. Subsequent passes added measured material maps, more trees, entrance detail, a new daylight sky and revised framing. The second set revealed depth loss in the aerial roadway, shelter overlap, misregistered door trim, reversed storefront lettering and blank windows. The following passes tiled the ground, adjusted near clipping with altitude, moved the planter, aligned door geometry and corrected the UV orientation. Compare [first aerial](artifacts/visual-qa/initial-7.jpg), [intermediate](artifacts/visual-qa/review-7.jpg) and [latest](artifacts/visual-qa/queen-day-7.jpg). The earlier sets are retained as development evidence. Browser automation also [tested movement](artifacts/visual-qa/queen-day-walk.json).

## Main and Queen daylight update

- The latest ten images use the queen-day run. Views 2 and 9 show clear-coated paint, textured tires and trim, nearby street reflections and the same vehicle silhouettes in both levels of detail. The camera modes and all 10 gallery assets were tested. Inspect [the original scene](artifacts/visual-qa/capture-2.jpg), [the white tire defect](artifacts/visual-qa/curb-2.jpg) and [the corrected render](artifacts/visual-qa/queen-day-2.jpg).
- Views 3 and 10 show an interpretation of the Dominion Building, with stone arches and a clock tower at the Queen Street frontage. The dome, clock faces, ground-floor entrances, cornices and light fixtures are authored approximations. The clock shows a fixed time. See [Brampton’s heritage register](https://www1.brampton.ca/EN/Arts-Culture-Tourism/Cultural-Heritage/Documents/Designation_Register.pdf#page=7).
- Retail windows retain baked details with a reflective layer on the near block. Oblique views expose flat interiors. The glass towers have projecting guards and slabs, but fenestration repeats. Parked vehicle reflections use one static street probe. Shadow updates are quantized to reduce cost. The gallery and measured performance are evidence for review, not an approval decision.

## Supporting records

[Research and engine choice](RESEARCH.md) · [System design](ARCHITECTURE.md) · [Location data](CITY_GENERATION.md) · [Art direction](VISUAL_STYLE.md) · [Sources](ASSET_MANIFEST.json) · [Licences](ASSET_LICENSES.md) · [Limitations](KNOWN_ISSUES.md)
