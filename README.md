# SYNTHARA - Autonomous Society

An original, browser-based 3D agent-based simulation. The city is generated from lightweight Three.js geometry, and residents use their own changing needs to select activities.

## Quick preview

After extraction, double-click `PLAY.html` to try the bundled offline build in Chrome or Edge. For development and reliable origin-specific save/load, use Vite below. The preview stores saves separately from the localhost version.

## Controls

- Drag to orbit; scroll to zoom.
- Overview, Street and Top camera presets; Focus resident positions the camera near the selected citizen.
- Click a visible citizen or choose a resident in the inspector.
- Pause/resume, 1x/2x/4x simulation speed.
- Toggle labels, selected A* route and shadows. Turn shadows off on slower devices.
- Food shortage, market restock, support payment and add resident (maximum 32) change actual simulation data.
- Save stores one checkpoint in this browser's local storage; Load restores it. Reset starts a new city, retaining the saved checkpoint. Saving does not transfer anything online. Local storage is browser/origin-specific; clearing browser data can erase a checkpoint.

## What makes the AI real?

Each resident has hunger, energy, happiness, money, and individual work/social motivation. Utility scores turn these values into priorities. The best feasible choice becomes an action, and A* computes the shortest path through a connected weighted pedestrian graph. The values change over time, and completed actions affect needs, money and resources. A shortage affects food feasibility and price; residents can respond by selecting other actions. Two citizens at the same social destination can interact. Residents working or resting are treated as indoors; their states remain visible in the inspector. Eating and social activities have basic outdoor gestures.

This is a rule-based multi-agent simulation, not a machine-learning or generative-AI model. Traffic is animated on fixed lanes and does not implement full traffic-light synchronization, pedestrian collision avoidance, or vehicle AI. Buildings do not have interactive interiors. Characters use original procedural geometry rather than imported art assets.

## Code architecture

| File | Responsibility |
| --- | --- |
| src/main.js | Rendering, scene lifecycle, controls, camera and save/load |
| src/world.js | City location data, weighted graph, A* shortest path |
| src/simulation.js | Agents, utility scores, decisions, resources and events |
| src/city.js | Procedural building architecture, scenery, road furniture, cars |
| src/characters.js | Character models, modest full-length outfits, hair, animations |
| src/ui.js | Dashboard, inspector, event controls, live trends |
| src/style.css | Responsive design and restrained color palette |
| tests/simulation.test.js | A* correctness, utility decisions, economy and state tests |

## Verification

```bash
npm test
npm run build
```

Automated Node tests compare all place-to-place A* route costs with Dijkstra, check connectivity and needs, run a 600-second simulation, and check scenario and restoration behavior. The project is designed for ordinary WebGL2-capable desktop browsers. Actual FPS and temperature vary with your laptop; use fewer residents, disable shadows, and close the browser during breaks.
