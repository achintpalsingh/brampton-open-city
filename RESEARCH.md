# Phase 0 research and technology decision

## Decision

Use a standalone Three.js WebGL 2 environment viewer to evaluate the Four Corners district on this machine. Keep the geodata, asset scale, material maps, collision shapes and test viewpoints independent of the renderer. This choice makes the block inspectable locally. It does not establish that this renderer or hardware can reach the daylight reference at an interactive frame rate. See the runtime captures and performance report for actual results.

The host audit identifies an i5-1145G7, Iris Xe integrated graphics and approximately 16 GB installed system memory. Windows reports an adapter memory value near 2 GiB. Integrated graphics share memory, so that value cannot establish dedicated VRAM. No Unreal editor was found in the initial tool check. The availability of a Vulkan utility does not establish support for every UE rendering feature.

## Engines and infrastructure

| Candidate | What transfers to this project | Decision |
| --- | --- | --- |
| [UE5 City Sample](https://dev.epicgames.com/documentation/en-us/unreal-engine/city-sample-project-unreal-engine-demonstration) | World Partition streams districts, Nanite handles detailed meshes, Virtual Shadow Maps improve shadows, and Lumen handles indirect lighting and reflections. Its procedural road and building workflow is useful for structuring an offline cook. | Preferred high-end evaluation target on suitable hardware. Epic recommends 64 GB RAM, at least 8 GB VRAM, DX12 and SSD storage for this particular sample. This machine falls short. These are sample recommendations, separate from [UE editor guidance](https://dev.epicgames.com/documentation/unreal-engine/hardware-and-software-specifications-for-unreal-engine?lang=en-US). A future comparison requires a compatible workstation, Unreal Editor and separately acquired sample content. |
| [Godot 4](https://github.com/godotengine/godot) | MIT engine, glTF workflow, native scene management and multiple [rendering paths](https://docs.godotengine.org/en/stable/tutorials/rendering/renderers.html). | Credible native alternative. Benchmark Forward+ against Mobile on this GPU before committing. Moving engines would require new terrain, materials, scene streaming, camera and visual test integration. |
| [Three.js WebGPU](https://threejs.org/manual/pages/webgpurenderer) | Modern backend with WebGL 2 fallback. Existing geospatial preprocessing and standard materials are reusable. | Keep WebGL 2 as the initial measured baseline. A WebGPU comparison needs a functioning hardware adapter and a second implementation of any backend-specific shaders or passes. No WebGPU performance benefit is assumed. |
| [CARLA](https://github.com/carla-simulator/carla) | Useful separation of road topology, surface geometry, markings and decoration. Its [RoadRunner workflow](https://carla.readthedocs.io/en/latest/tuto_M_generate_map/) couples meshes with OpenDRIVE. | A simulator integration would bring Unreal and version-specific dependencies. The [0.9.15 Digital Twin Tool](https://carla.readthedocs.io/en/0.9.15/adv_digital_twin/) is documented as experimental. It can leave scenery incomplete. The code license alone does not settle each asset's terms. |
| [Cesium for Unreal](https://github.com/CesiumGS/cesium-unreal) | Apache 2.0 plugin for georeferencing and streaming 3D Tiles, imagery and terrain. | Candidate for regional context at larger scale. Requires UE plus a licensed data source. The plugin license does not grant rights to all provider datasets. For a 500 m block, a projected local coordinate frame is adequate. |

### Reverse engineering and offline tools

- [OpenRW](https://github.com/rwengine/openrw) is a GPL-3.0 C++ recreation of a legacy executable. It is useful as an example of separating asset loading from rendering. Its original game data dependencies, renderer, licensing and content formats do not suit a direct merge. No original game binaries, meshes or textures are needed.
- [Blosm](https://github.com/vvoovv/blosm) supports importing OSM geometry, terrain and building materials into Blender. Use OSM and independently licensed inputs if adopting this path. An importer cannot grant extraction or redistribution rights to commercial imagery.
- [BlenderGIS](https://github.com/domlysz/BlenderGIS) supports geographic data, raster and contour processing. A future offline workflow can align terrain and building rings, edit high-value corner buildings in Blender, bake normals and AO, then export metre-scale glTF with district-relative origins. Install Blender and compatible add-on versions for that workflow. No add-on code is required inside the web viewer.

These are engineering comparisons based on upstream documentation and repositories. No cross-engine benchmark or successful native port is claimed.

## Brampton sources and accuracy limits

The [City of Brampton](https://www.brampton.ca/EN/City-Hall/Access-Privacy/pages/open-data.aspx) publishes its [GeoHub](https://geohub.brampton.ca/). The following service metadata was queried directly during this review.

| Source | Confirmed use and limits |
| --- | --- |
| [Streets layer](https://maps1.brampton.ca/arcgis/rest/services/COB/Common/MapServer/1?f=pjson) | City of Brampton polylines include street names, direction, classification, length, construction status and endpoint elevation fields. No width field was listed. Check the availability, datum and units of elevation values before use. Road widths and curb radii require independent measurement or explicit estimates. Check the layer-specific reuse terms before redistribution. |
| [Building Footprints](https://services3.arcgis.com/rl7ACuZkiFsmDA2g/ArcGIS/rest/services/Building_Footprints/FeatureServer/0?f=json) | The City of Brampton polygon service has area and perimeter fields and no building-height field. [Publisher metadata](https://www.arcgis.com/sharing/rest/content/items/6cfdf355719a452ba445ca35cb0bbd88?f=pjson) reports CC BY without a version in the license field. Credit the City and describe changes. A footprint cannot verify floor counts, materials or active tenants. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) and [Geofabrik Ontario](https://download.geofabrik.de/north-america/canada/ontario.html) | Use local feature IDs, tagged heights, levels, access roads and land use where present. For updates, crop the regional PBF offline, preserve source IDs and extract dates, and check duplicate footprints. Credit OpenStreetMap contributors, link ODbL and evaluate database share-alike obligations when distributing adapted data. Keep municipal and OSM source layers identifiable. |
| [Brampton streetscape scope](https://www.brampton.ca/EN/City-Hall/News/Pages/Service-and-Information-Update.aspx/532) | The downtown works include Main between Nelson and Wellington and Queen between Mill and Chapel. Document which construction period is being depicted. Permanent architectural choices and temporary closures are separate. |

### Terrain and photographs

1. Check the [Natural Resources Canada HRDEM](https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995) footprint for the district. Use bare-earth DTM elevations for terrain and compare DSM with DTM over roofs where compatible. Confirm local coverage, resolution, datums and acquisition dates before accepting heights. Trees and incomplete scans can invalidate roof estimates.
2. Review [Geospatial Ontario orthophotography](https://data.ontario.ca/dataset/open-ontario-imagery) for a released, appropriately licensed local collection. Confirm year and ground sampling distance before using it for road edges or surface estimates. Coverage and release status for this exact block remain unverified.
3. [Mapillary's terms for images](https://help.mapillary.com/hc/en-us/articles/115001770409-CC-BY-SA-license-for-open-data) provide an attribution and share-alike route. Record photographer, link, license and changes before any use. Prefer field photography with appropriate permissions for close-up storefronts. [Google Street View policy](https://developers.google.com/maps/documentation/streetview/policies) restricts scraping and caching. No imagery extraction, derived textures or offline copies are recommended.

## Asset and rendering decisions

- Prioritize [Poly Haven](https://polyhaven.com/license) and [ambientCG](https://docs.ambientcg.com/license/) CC0 downloads. Record exact asset URLs, authors, units, modifications and texture resolution. Asset licenses and website/API terms are distinct.
- [Fab's Standard License](https://www.fab.com/eula) restricts standalone asset redistribution. Review each entitlement before shipping raw browser-accessible assets. Legacy [Quixel Bridge UE-only content](https://dev.epicgames.com/documentation/en-us/unreal-engine/quixel-bridge-plugin-for-unreal-engine) is unsuitable for this viewer. Check any separate Fab acquisition independently.
- [Sketchfab](https://sketchfab.com/developers/download-api/guidelines) has per-model licenses and attribution requirements. Screen author and redistribution terms. Exclude editorial-only and noncommercial assets from a commercial pipeline.
- For the next fidelity comparison, retain true dimensions, calibrated material scale and camera height across renderers. Use sRGB for base color and linear data for roughness, metalness, normal and AO. Test indirect light with a daylight environment and baked occlusion. Compare glass reflection probes against the sky-only baseline. Reserve near-field dynamic shadows for sidewalk detail and use distance-based mesh simplification and texture mipmaps farther out.
- For expansion, separate tile metadata from mesh payloads. Assign each footprint a stable owner, preserve shared road endpoints across boundaries, and deduplicate by source identifier. Keep a small ring of prefetched cells around the camera. Measure cold and warm loads, frame-time percentiles, draw calls and memory while crossing tile seams. Verify the renderer adapter before comparing hardware results with software-rendered captures.

The source review sets an implementation direction. Terrain acquisition, field measurements, individual rights clearances and higher-end rendering tests should only be marked complete when evidence is available.
