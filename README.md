# Interactive portfolio

A scroll-driven 3D portfolio. Each project is a story told with a Blender-built miniature, rendered live in the browser.

- **UAV traffic surveillance:** a drone watching a simulated city, with detection and violation flow
- **Smart parking:** ESP32 sensors, MQTT and a cloud dashboard
- **Truck Rumble:** how a truck's engine becomes controller vibration

## Stack
Vite, React 19, TypeScript, Tailwind 4, three.js with react-three-fiber and drei, React Router.
3D assets are made by headless Blender Python scripts in `blender/` and exported as GLB to `public/models/`.

## Run
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
npm run preview
```

## Rebuild the 3D models (Blender 5.3)
```bash
blender -b --factory-startup -P blender/truck.py
```
The other scripts are `city.py`, `vehicles.py`, `drone.py` and `parking.py`. They share `blender/common.py`.

## Notes
The truck, road and game values on the Truck Rumble page are simulated. The vibration mixer is a port of the plugin's C++ logic.