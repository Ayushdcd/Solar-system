import * as THREE from "three";

export default class PlanetView {
  constructor(scene, camera, controls) {
    this.scene = scene;
    this.camera = camera;
    this.controls = controls;

    this.active = false;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.currentPlanet = null;
    this._createPanel();
  }

  _createPanel() {
    // Inject fonts
    const fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href = "https://fonts.googleapis.com/css2?family=Orbitron:wght@400;700;900&family=Space+Mono:ital,wght@0,400;0,700;1,400&display=swap";
    document.head.appendChild(fontLink);

    // Inject styles
    const style = document.createElement("style");
    style.textContent = `
      :root {
        --panel-bg: rgba(4, 8, 20, 0.92);
        --panel-border: rgba(80, 180, 255, 0.3);
        --accent: #50b4ff;
        --accent2: #ff6b35;
        --text: #c8e0ff;
        --dim: rgba(200, 224, 255, 0.45);
      }

      #planet-panel {
        position: fixed;
        top: 0; right: 0;
        width: 340px;
        height: 100vh;
        background: var(--panel-bg);
        border-left: 1px solid var(--panel-border);
        backdrop-filter: blur(20px);
        transform: translateX(100%);
        transition: transform 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        z-index: 100;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        font-family: 'Space Mono', monospace;
      }

      #planet-panel.visible {
        transform: translateX(0);
      }

      .panel-header {
        padding: 28px 28px 0;
        position: relative;
      }

      .panel-close {
        position: absolute;
        top: 20px; right: 20px;
        width: 32px; height: 32px;
        background: rgba(80, 180, 255, 0.1);
        border: 1px solid var(--panel-border);
        border-radius: 50%;
        color: var(--accent);
        font-size: 16px;
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: background 0.2s, transform 0.2s;
        line-height: 1;
      }
      .panel-close:hover {
        background: rgba(80, 180, 255, 0.25);
        transform: rotate(90deg);
      }

      .esc-hint {
        position: absolute;
        top: 58px; right: 20px;
        font-size: 9px;
        letter-spacing: 1.5px;
        color: rgba(80, 180, 255, 0.4);
        font-family: 'Space Mono', monospace;
        text-transform: uppercase;
        pointer-events: none;
      }

      .panel-index {
        font-family: 'Orbitron', monospace;
        font-size: 10px;
        letter-spacing: 3px;
        color: var(--accent);
        text-transform: uppercase;
        margin-bottom: 6px;
        opacity: 0.7;
      }

      .panel-name {
        font-family: 'Orbitron', monospace;
        font-size: 32px;
        font-weight: 900;
        color: #fff;
        letter-spacing: 1px;
        line-height: 1;
        margin-bottom: 4px;
      }

      .panel-type {
        font-size: 11px;
        color: var(--dim);
        letter-spacing: 2px;
        text-transform: uppercase;
        margin-bottom: 24px;
      }

      .panel-divider {
        height: 1px;
        background: linear-gradient(90deg, var(--accent) 0%, transparent 100%);
        margin: 0 28px;
        opacity: 0.4;
      }

      .panel-body {
        flex: 1;
        overflow-y: auto;
        padding: 24px 28px 28px;
        scrollbar-width: thin;
        scrollbar-color: var(--accent) transparent;
      }

      .panel-description {
        font-size: 12px;
        line-height: 1.8;
        color: var(--text);
        margin-bottom: 28px;
        opacity: 0.85;
      }

      .stats-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-bottom: 28px;
      }

      .stat-card {
        background: rgba(80, 180, 255, 0.05);
        border: 1px solid rgba(80, 180, 255, 0.15);
        border-radius: 8px;
        padding: 14px 12px;
        transition: border-color 0.2s, background 0.2s;
      }
      .stat-card:hover {
        border-color: rgba(80, 180, 255, 0.4);
        background: rgba(80, 180, 255, 0.1);
      }

      .stat-label {
        font-size: 9px;
        letter-spacing: 2px;
        color: var(--accent);
        text-transform: uppercase;
        margin-bottom: 6px;
        opacity: 0.7;
      }

      .stat-value {
        font-family: 'Orbitron', monospace;
        font-size: 13px;
        font-weight: 700;
        color: #fff;
        line-height: 1.2;
      }

      .stat-unit {
        font-size: 9px;
        color: var(--dim);
        margin-top: 2px;
      }

      .facts-section {
        margin-bottom: 24px;
      }

      .facts-title {
        font-family: 'Orbitron', monospace;
        font-size: 10px;
        letter-spacing: 3px;
        color: var(--accent);
        text-transform: uppercase;
        margin-bottom: 12px;
        opacity: 0.7;
      }

      .fact-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        margin-bottom: 10px;
        font-size: 11px;
        line-height: 1.6;
        color: var(--text);
        opacity: 0.8;
      }

      .fact-item::before {
        content: '▸';
        color: var(--accent2);
        flex-shrink: 0;
        margin-top: 1px;
      }

      .moons-bar {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
        margin-top: 6px;
      }

      .moon-dot {
        width: 8px; height: 8px;
        border-radius: 50%;
        background: var(--accent);
        opacity: 0.5;
      }

      .back-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        background: none;
        border: 1px solid var(--panel-border);
        color: var(--accent);
        font-family: 'Orbitron', monospace;
        font-size: 10px;
        letter-spacing: 2px;
        text-transform: uppercase;
        padding: 12px 20px;
        border-radius: 6px;
        cursor: pointer;
        transition: background 0.2s, border-color 0.2s;
        width: 100%;
        justify-content: center;
        margin-top: 8px;
      }
      .back-btn:hover {
        background: rgba(80, 180, 255, 0.1);
        border-color: var(--accent);
      }

      #click-hint {
        position: fixed;
        bottom: 28px;
        left: 50%;
        transform: translateX(-50%);
        font-family: 'Space Mono', monospace;
        font-size: 11px;
        color: rgba(200, 224, 255, 0.45);
        letter-spacing: 2px;
        pointer-events: none;
        transition: opacity 0.4s;
      }
      #click-hint.hidden { opacity: 0; }
    `;
    document.head.appendChild(style);

    // Panel HTML
    this.panel = document.createElement("div");
    this.panel.id = "planet-panel";
    this.panel.innerHTML = `
      <div class="panel-header">
        <button class="panel-close" id="panel-close-btn">✕</button>
        <span class="esc-hint">ESC</span>
        <div class="panel-index" id="panel-index">PLANET 01</div>
        <div class="panel-name" id="panel-name">Earth</div>
        <div class="panel-type" id="panel-type">Terrestrial Planet</div>
      </div>
      <div class="panel-divider"></div>
      <div class="panel-body">
        <p class="panel-description" id="panel-description"></p>
        <div class="stats-grid" id="panel-stats"></div>
        <div class="facts-section">
          <div class="facts-title">Notable Facts</div>
          <div id="panel-facts"></div>
        </div>
        <button class="back-btn" id="panel-back-btn">← Return to Solar System</button>
      </div>
    `;
    document.body.appendChild(this.panel);

    document.getElementById("panel-close-btn").addEventListener("click", () => this.exit());
    document.getElementById("panel-back-btn").addEventListener("click", () => this.exit());

    // Click hint
    this.hint = document.createElement("div");
    this.hint.id = "click-hint";
    this.hint.textContent = "CLICK A PLANET TO EXPLORE";
    document.body.appendChild(this.hint);
  }

  showPlanet(planetData) {
    this.clear();

    const loader = new THREE.TextureLoader();
    const material = new THREE.MeshStandardMaterial({
      map: loader.load(planetData.texture),
      roughness: 0.6,
      metalness: 0.1,
    });

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(5, 64, 64), material);
    this.group.add(mesh);

    const light = new THREE.PointLight(0xffffff, 3);
    light.position.set(10, 10, 10);
    this.group.add(light);

    this.currentPlanet = mesh;
    this.active = true;

    this.camera.position.set(0, 0, 15);
    if (this.controls) {
      this.controls.target.set(0, 0, 0);
      this.controls.update();
    }

    // Populate panel
    const info = PLANET_DATA[planetData.name];
    if (info) {
      document.getElementById("panel-index").textContent = `PLANET ${String(info.order).padStart(2, "0")}`;
      document.getElementById("panel-name").textContent = planetData.name.toUpperCase();
      document.getElementById("panel-type").textContent = info.type;
      document.getElementById("panel-description").textContent = info.description;

      const statsEl = document.getElementById("panel-stats");
      statsEl.innerHTML = info.stats.map(s => `
        <div class="stat-card">
          <div class="stat-label">${s.label}</div>
          <div class="stat-value">${s.value}</div>
          <div class="stat-unit">${s.unit}</div>
        </div>
      `).join("");

      const factsEl = document.getElementById("panel-facts");
      factsEl.innerHTML = info.facts.map(f => `
        <div class="fact-item">${f}</div>
      `).join("");
    }

    this.panel.classList.add("visible");
    this.hint.classList.add("hidden");
  }

  update() {
    if (this.active && this.currentPlanet) {
      this.currentPlanet.rotation.y += 0.003;
    }
  }

  exit() {
    this.panel.classList.remove("visible");
    this.clear();
    this.active = false;
    this.hint.classList.remove("hidden");
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
  }
}

const PLANET_DATA = {
  Mercury: {
    order: 1, type: "Terrestrial Planet",
    description: "The smallest planet in our solar system and the closest to the Sun. Mercury has virtually no atmosphere to retain heat, causing extreme temperature swings from scorching days to frigid nights.",
    stats: [
      { label: "Diameter", value: "4,879", unit: "km" },
      { label: "Day Length", value: "58.6", unit: "Earth days" },
      { label: "Year Length", value: "88", unit: "Earth days" },
      { label: "Moons", value: "0", unit: "natural satellites" },
      { label: "Avg Temp", value: "167°C", unit: "surface average" },
      { label: "Distance", value: "57.9M", unit: "km from Sun" },
    ],
    facts: [
      "Mercury has the most extreme temperature variation of any planet, from -180°C to 430°C.",
      "Despite being closest to the Sun, Venus is hotter due to its thick atmosphere.",
      "A day on Mercury lasts longer than its year.",
      "Mercury has a massive iron core making up about 85% of its radius.",
    ]
  },
  Venus: {
    order: 2, type: "Terrestrial Planet",
    description: "Often called Earth's twin due to similar size, Venus is the hottest planet with a thick toxic atmosphere of carbon dioxide and sulfuric acid clouds, creating a runaway greenhouse effect.",
    stats: [
      { label: "Diameter", value: "12,104", unit: "km" },
      { label: "Day Length", value: "243", unit: "Earth days" },
      { label: "Year Length", value: "225", unit: "Earth days" },
      { label: "Moons", value: "0", unit: "natural satellites" },
      { label: "Avg Temp", value: "465°C", unit: "surface average" },
      { label: "Distance", value: "108.2M", unit: "km from Sun" },
    ],
    facts: [
      "Venus rotates backwards compared to most planets — the Sun rises in the west.",
      "Surface pressure is 92 times greater than Earth's, equivalent to 900m underwater.",
      "Venus is the brightest natural object in the night sky after the Moon.",
      "A day on Venus is longer than its year.",
    ]
  },
  Earth: {
    order: 3, type: "Terrestrial Planet",
    description: "Our home world — the only known planet to harbor life. Earth's liquid water oceans, oxygen-rich atmosphere, and protective magnetic field create conditions uniquely suited for complex life.",
    stats: [
      { label: "Diameter", value: "12,742", unit: "km" },
      { label: "Day Length", value: "24", unit: "hours" },
      { label: "Year Length", value: "365.25", unit: "days" },
      { label: "Moons", value: "1", unit: "natural satellite" },
      { label: "Avg Temp", value: "15°C", unit: "surface average" },
      { label: "Distance", value: "149.6M", unit: "km from Sun" },
    ],
    facts: [
      "Earth is the densest planet in the solar system.",
      "The Moon stabilizes Earth's axial tilt, making our climate more stable.",
      "Earth's magnetic field deflects harmful solar wind, protecting life.",
      "Over 70% of Earth's surface is covered by water.",
    ]
  },
  Mars: {
    order: 4, type: "Terrestrial Planet",
    description: "The Red Planet gets its distinctive color from iron oxide (rust) covering its surface. Mars hosts the solar system's tallest volcano and longest canyon, and may once have had liquid water.",
    stats: [
      { label: "Diameter", value: "6,779", unit: "km" },
      { label: "Day Length", value: "24.6", unit: "hours" },
      { label: "Year Length", value: "687", unit: "Earth days" },
      { label: "Moons", value: "2", unit: "Phobos & Deimos" },
      { label: "Avg Temp", value: "-63°C", unit: "surface average" },
      { label: "Distance", value: "227.9M", unit: "km from Sun" },
    ],
    facts: [
      "Olympus Mons on Mars is the tallest volcano in the solar system at 22 km high.",
      "Valles Marineris is a canyon system stretching 4,000 km — as wide as the USA.",
      "Mars has two small moons, Phobos and Deimos, likely captured asteroids.",
      "A Martian day (sol) is only 37 minutes longer than an Earth day.",
    ]
  },
  Jupiter: {
    order: 5, type: "Gas Giant",
    description: "The king of planets — Jupiter is more than twice as massive as all other planets combined. Its Great Red Spot is a storm that has raged for over 350 years, larger than Earth itself.",
    stats: [
      { label: "Diameter", value: "139,820", unit: "km" },
      { label: "Day Length", value: "9.9", unit: "hours" },
      { label: "Year Length", value: "11.9", unit: "Earth years" },
      { label: "Moons", value: "95", unit: "known moons" },
      { label: "Avg Temp", value: "-108°C", unit: "cloud tops" },
      { label: "Distance", value: "778.5M", unit: "km from Sun" },
    ],
    facts: [
      "Jupiter's Great Red Spot is a storm larger than Earth that's been raging for centuries.",
      "Jupiter has the shortest day of all planets, rotating once every 10 hours.",
      "The four Galilean moons — Io, Europa, Ganymede, Callisto — were discovered in 1610.",
      "Europa may harbor a liquid ocean beneath its icy crust, potentially hosting life.",
    ]
  },
  Saturn: {
    order: 6, type: "Gas Giant",
    description: "Iconic for its stunning ring system, Saturn is the least dense planet — it would float in water. Its rings are made of billions of ice and rock particles, some as small as grains of sand.",
    stats: [
      { label: "Diameter", value: "116,460", unit: "km" },
      { label: "Day Length", value: "10.7", unit: "hours" },
      { label: "Year Length", value: "29.4", unit: "Earth years" },
      { label: "Moons", value: "146", unit: "known moons" },
      { label: "Avg Temp", value: "-138°C", unit: "cloud tops" },
      { label: "Distance", value: "1.43B", unit: "km from Sun" },
    ],
    facts: [
      "Saturn's rings extend up to 282,000 km from the planet but are only ~100m thick.",
      "Saturn is less dense than water — it would float if you had a big enough bathtub.",
      "Titan, Saturn's largest moon, has lakes and rivers of liquid methane.",
      "Saturn has the most moons of any planet in our solar system.",
    ]
  },
  Uranus: {
    order: 7, type: "Ice Giant",
    description: "Uranus rotates on its side with an axial tilt of 98°, essentially rolling around the Sun. This ice giant has the coldest planetary atmosphere and a faint ring system of its own.",
    stats: [
      { label: "Diameter", value: "50,724", unit: "km" },
      { label: "Day Length", value: "17.2", unit: "hours" },
      { label: "Year Length", value: "84", unit: "Earth years" },
      { label: "Moons", value: "27", unit: "known moons" },
      { label: "Avg Temp", value: "-195°C", unit: "coldest planet" },
      { label: "Distance", value: "2.87B", unit: "km from Sun" },
    ],
    facts: [
      "Uranus rotates nearly on its side — its poles experience 42 years of sunlight then 42 years of darkness.",
      "Uranus has 13 known rings, discovered in 1977.",
      "Its moons are named after Shakespeare and Alexander Pope characters.",
      "Uranus is the coldest planet despite not being the farthest from the Sun.",
    ]
  },
  Neptune: {
    order: 8, type: "Ice Giant",
    description: "The windiest planet, Neptune hosts storms with speeds exceeding 2,100 km/h. This deep blue world was the first planet predicted by mathematics before it was directly observed.",
    stats: [
      { label: "Diameter", value: "49,244", unit: "km" },
      { label: "Day Length", value: "16.1", unit: "hours" },
      { label: "Year Length", value: "165", unit: "Earth years" },
      { label: "Moons", value: "16", unit: "known moons" },
      { label: "Avg Temp", value: "-201°C", unit: "cloud tops" },
      { label: "Distance", value: "4.50B", unit: "km from Sun" },
    ],
    facts: [
      "Neptune has the fastest winds in the solar system, reaching 2,100 km/h.",
      "Neptune was discovered in 1846 based on mathematical predictions alone.",
      "Triton, its largest moon, orbits backwards and is slowly spiraling inward.",
      "One year on Neptune lasts 165 Earth years — it has only completed one orbit since its discovery.",
    ]
  },
};