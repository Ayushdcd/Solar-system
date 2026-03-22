import * as THREE from "three";
import { OrbitControls } from 'jsm/controls/OrbitControls.js';
import PlanetView from "./PlanetView.js";

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);
camera.position.set(0, 20, 45);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.5;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.minDistance = 10;
controls.maxDistance = 500;

// Save & restore camera state when entering/exiting planet view
let savedCameraPos = null;
let savedControlsTarget = null;

const loader = new THREE.TextureLoader();

// Planet view (detail mode)
const planetView = new PlanetView(scene, camera, controls);


// 🌌 STARFIELD (INFINITE)
function createStarfield() {
  const geometry = new THREE.BufferGeometry();
  const vertices = [];

  for (let i = 0; i < 6000; i++) {
    vertices.push(
      THREE.MathUtils.randFloatSpread(2000),
      THREE.MathUtils.randFloatSpread(2000),
      THREE.MathUtils.randFloatSpread(2000)
    );
  }

  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(vertices, 3)
  );

  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color: 0xffffff, size: 1 })
  );
}

scene.add(createStarfield());


// ☀️ SUN
const sun = new THREE.Mesh(
  new THREE.SphereGeometry(5, 64, 64),
  new THREE.MeshBasicMaterial({
    map: loader.load("./textures/8k_sun.jpg")
  })
);
scene.add(sun);


// 💡 LIGHTING
const sunlight = new THREE.PointLight(0xffffff, 4, 2000);
scene.add(sunlight);

scene.add(new THREE.AmbientLight(0x404040, 0.5));

const rimLight = new THREE.DirectionalLight(0xffffff, 1);
rimLight.position.set(50, 50, 50);
scene.add(rimLight);


// 🪐 PLANET CREATOR
function createPlanet(name, size, texture, distance, orbitSpeed, rotationSpeed) {

  const tex = loader.load(texture, (t) => {
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  });

  const material = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.7,
    metalness: 0.1,
    emissive: new THREE.Color(0x111111),
    emissiveIntensity: 0.3
  });

  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(size, 32, 32),
    material
  );

  // 🌟 Glow
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(size * 1.2, 16, 16),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide
    })
  );
  mesh.add(glow);

  const orbit = new THREE.Object3D();
  orbit.add(mesh);
  mesh.position.x = distance;

  scene.add(orbit);

  // 🟢 Orbit ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(distance - 0.05, distance + 0.05, 64),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2
    })
  );
  ring.rotation.x = Math.PI / 2;
  scene.add(ring);

  // 🏷️ Label
  const label = document.createElement("div");
  label.innerText = name;
  label.style.position = "absolute";
  label.style.color = "white";
  label.style.fontSize = "12px";
  document.body.appendChild(label);

  return { name, mesh, orbit, orbitSpeed, rotationSpeed, label, texture };
}


// 🪐 PLANETS
const planets = [
  createPlanet("Mercury", 0.5, "./textures/8k_mercury.jpg", 7, 0.004, 0.002),
  createPlanet("Venus", 0.9, "./textures/8k_venus_surface.jpg", 10, 0.003, 0.002),
  createPlanet("Earth", 1, "./textures/00_earthmap1k.jpg", 13, 0.002, 0.01),
  createPlanet("Mars", 0.7, "./textures/8k_mars.jpg", 16, 0.0015, 0.008),
  createPlanet("Jupiter", 2.5, "./textures/8k_jupiter.jpg", 22, 0.001, 0.02),
  createPlanet("Saturn", 2.2, "./textures/8k_saturn.jpg", 28, 0.0008, 0.018),
  createPlanet("Uranus", 1.6, "./textures/2k_uranus.jpg", 34, 0.0005, 0.015),
  createPlanet("Neptune", 1.5, "./textures/2k_neptune.jpg", 40, 0.0003, 0.012),
];

// Map mesh → planet data for quick lookup on click
const meshToPlanet = new Map();
planets.forEach(p => meshToPlanet.set(p.mesh, p));


// 🖱️ HOVER + CLICK SYSTEM
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let hoveredPlanet = null;
let isDragging = false;
let mouseDownPos = { x: 0, y: 0 };

window.addEventListener("mousemove", (event) => {
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
});

window.addEventListener("mousedown", (event) => {
  mouseDownPos = { x: event.clientX, y: event.clientY };
  isDragging = false;
});

window.addEventListener("mousemove", (event) => {
  const dx = event.clientX - mouseDownPos.x;
  const dy = event.clientY - mouseDownPos.y;
  if (Math.sqrt(dx * dx + dy * dy) > 4) isDragging = true;
});

window.addEventListener("click", (event) => {
  // Ignore clicks on the panel UI
  if (event.target.closest("#planet-panel")) return;
  // Ignore drag-clicks (orbit controls)
  if (isDragging) return;
  // Don't allow clicks while in detail view
  if (planetView.active) return;

  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(planets.map(p => p.mesh), false);

  if (intersects.length > 0) {
    const clickedMesh = intersects[0].object;
    const planet = meshToPlanet.get(clickedMesh);

    if (planet) {
      // Save camera & controls state
      savedCameraPos = camera.position.clone();
      savedControlsTarget = controls.target.clone();

      // Hide solar system labels
      planets.forEach(p => { p.label.style.display = "none"; });

      // Hide sun and planet orbits/meshes (keep starfield)
      sun.visible = false;
      planets.forEach(p => { p.orbit.visible = false; });

      planetView.showPlanet({ name: planet.name, texture: planet.texture });
    }
  }
});

// Override PlanetView exit to restore solar system
const originalExit = planetView.exit.bind(planetView);
planetView.exit = function () {
  originalExit();

  sun.visible = true;
  planets.forEach(p => {
    p.orbit.visible = true;
    p.label.style.display = "";
  });

  if (savedCameraPos) {
    camera.position.copy(savedCameraPos);
    controls.target.copy(savedControlsTarget);
    controls.update();
  }
};

// Cursor pointer on hover
window.addEventListener("mousemove", () => {
  if (planetView.active) return;
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(planets.map(p => p.mesh), false);
  renderer.domElement.style.cursor = hits.length > 0 ? "pointer" : "default";
});


let lastRaycastTime = 0;
const RAYCAST_INTERVAL = 100;


// 🔄 ANIMATION
function animate() {
  requestAnimationFrame(animate);

  if (!planetView.active) {
    sun.rotation.y += 0.002;

    planets.forEach(p => {
      p.orbit.rotation.y += p.orbitSpeed;
      p.mesh.rotation.y += p.rotationSpeed;

      // Label update
      const pos = p.mesh.position.clone();
      pos.applyMatrix4(p.mesh.parent.matrixWorld);
      pos.project(camera);

      const x = (pos.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-pos.y * 0.5 + 0.5) * window.innerHeight;

      p.label.style.left = `${x}px`;
      p.label.style.top = `${y}px`;
    });

    // ⚡ Throttled raycasting for hover highlight
    const now = performance.now();
    if (now - lastRaycastTime > RAYCAST_INTERVAL) {
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(planets.map(p => p.mesh), false);

      if (intersects.length > 0) {
        const obj = intersects[0].object;
        if (hoveredPlanet !== obj) {
          if (hoveredPlanet) hoveredPlanet.material.emissive.set(0x111111);
          hoveredPlanet = obj;
          obj.material.emissive.set(0x555555);
        }
      } else {
        if (hoveredPlanet) hoveredPlanet.material.emissive.set(0x111111);
        hoveredPlanet = null;
      }

      lastRaycastTime = now;
    }
  }

  planetView.update();
  renderer.render(scene, camera);
}

animate();


// 🔄 RESIZE
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});