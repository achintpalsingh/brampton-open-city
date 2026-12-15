# Test report

## Automated

- `npm.cmd run build` — passed; bundles `main.js` and local modules into `game.js`.
- `npm.cmd test` — passed, 10 tests covering driving movement, collision helpers, vehicle characteristics, indicators, lights, and footprint geometry.
- `npm.cmd run test:scene` — passed; verified playable startup, streamed local streets, landmarks, pedestrians, nearby traffic, camera-scene geometry, and a landmark jump beyond downtown.

The scene test uses stubbed DOM and GPU rendering. It verifies scene setup and actions, not rendered pixels or audio output.

## Browser checks

Using a fresh local server and Chromium browser:

- The game initialized and displayed the 3D street scene without the earlier startup exception.
- Acceleration changed vehicle speed and position.
- Weather selection changed the active mode to rain.
- The local music panel and file input opened.
- The full Brampton road map panel opened and rendered its 900 × 600 canvas.

No local music file was available for playback testing. The browser check did not establish a 60 FPS target or verify all camera modes and weather settings.
