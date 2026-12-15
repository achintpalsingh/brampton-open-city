# Phase 0 architecture
The root entry imports phase0/viewer.mjs and never instantiates the old game, vehicle physics, character, radio or mission systems. The graphics reset replaces the old game loop, world loader, title card, HUD, building extrusions and light setup. Useful local assets, the corner layout, geographic data and pure geometry queries remain reusable.

| Component | Responsibility |
|---|---|
| extract.mjs, core.json | Offline coverage filter and projection of OSM records |
| roads.mjs | Batched street strips, lot aisles, paths and tiled terrain |
| buildings.mjs | Winding checks, polygon and roof triangulation, window bays and trim, geometry grouped by material and 145 m spatial cell |
| corners.mjs | Adapted Four Corners geometry, storefront UVs, signal heads, street signs, benches and plaza |
| trees.mjs, ../models.mjs | Decimated trees and lamp meshes, locally rendered tree impostors and nearest-tree pool, bus shelter |
| parked.mjs | Three licensed vehicle designs with near and far GLBs, curb contact and a street reflection probe |
| light.mjs | PBR sets, HDR diffuse and specular approximation, ACES exposure, sun shadows |
| camera.mjs | Metre-scale ground and aerial controls, point-in-polygon and segment clearance, parking obstacles |
| qa.mjs | Chrome runtime screenshots and frame metrics |

The Dominion Building is modeled in dominion.mjs. The high and low detail parked vehicles are built by fleet-bake.mjs. The city-only viewer loads the generated assets directly. To regenerate them in a development environment, use @gltf-transform/core and @gltf-transform/extensions 4.5.1 and meshoptimizer 0.24.0. Run node phase0/fleet-bake.mjs, then node phase0/manifest.mjs. The bake preserves texture coordinates on textured parts, groups surface materials and simplifies mesh indices. Vehicle swaps occur at 14 m or 24 m with hysteresis. A single 256 px cube capture, filtered at load, supplies static local reflections. Low mode skips this pass. The sun shadow map is refreshed after six metres of camera displacement.

The standalone district is a bounded load with asynchronous resources. Frustum culling applies to building batches. Distant tree instances have two crossed masked planes. Three nearby full models replace these at 24 m. Main Street has a permanent set of detailed trees. Wider city tiles in the archived project are not loaded. Dynamic district eviction, terrain streaming, baked lightmaps, per-building reflection probes and GPU texture compression remain future work.

The earlier game used box traffic, very simple people, repeated facades, estimated heights, oversized tree crowns and a still image at startup. Its bundle game.js and main.js do not control this viewer. Use the source-linked RESEARCH.md for the engine comparison.
