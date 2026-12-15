# Phase 0 performance
Chrome headless at 1152 × 648 with MSAA on Windows. The graphics adapter reported by ANGLE was ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11). Browser WebGPU exposure was true. The scene used WebGL2.

The first renderer submission occurred 14.44 s after viewer initialization began. This includes geometry, HDR and model setup and excludes module fetches and any late texture uploads. The browser reported 233 active geometries and 92 textures for the first capture. Heap is JavaScript memory only. No claim is made about total GPU memory or process RSS.

| View | Scene | FPS | Draws | Triangles | JS heap MiB |
|---|---|---:|---:|---:|---:|
| 1 | Four Corners | 50.9 | 422 | 922091 | 103.9 |
| 2 | Main Street North | 50.8 | 293 | 778410 | 113.4 |
| 3 | Queen Street East | 60.0 | 275 | 587176 | 108.9 |
| 4 | Commercial storefronts | 55.0 | 245 | 676068 | 109.3 |
| 5 | Residential frontage | 60.1 | 67 | 191003 | 99.1 |
| 6 | Traffic infrastructure | 50.8 | 431 | 964286 | 118.0 |
| 7 | Downtown from above | 47.0 | 675 | 1317393 | 124.3 |
| 8 | Shop materials | 60.0 | 142 | 524866 | 119.6 |
| 9 | Parked vehicles | 59.9 | 266 | 701968 | 103.6 |
| 10 | Garden Square and the Dominion clock | 60.0 | 209 | 500749 | 122.4 |

Each FPS estimate uses the first eleven consecutive requestAnimationFrame intervals after changing presets and resetting the sample. These short intervals include possible shader compilation, GPU contention and browser scheduling. They do not establish sustained performance. Raw samples are in [queen-day.json](artifacts/visual-qa/queen-day.json).

A separate [eight-second walk](artifacts/visual-qa/queen-motion-motion.json) on the queen-day build covered 21.30 m on Main Street North at 52.6 FPS on average. The 95th-percentile frame time was 33.5 ms. This run used the same resolution with the review overlay hidden. It represents a warmed, short route on this system. [Last frame](artifacts/visual-qa/queen-motion-motion.jpg).

The walk check moved the camera 0.49 m. Flight and landing recorded heights of 12 and 1.69 m. See [queen-day-walk.json](artifacts/visual-qa/queen-day-walk.json). Run node phase0/qa.mjs with a fresh label while the local server is on port 3219. Use node phase0/report.mjs followed by that label to regenerate the gallery and performance report.
