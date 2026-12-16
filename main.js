/* =============================================================
   HOTEL OF TOMORROW — AR EDITION
   A simplified WebXR rebuild of the touchscreen kiosk experience:
   hotel selection -> walkthrough -> feedback.

   AR-only by design — the environment (sky/floor/stars) hides itself
   on session start so the hotel is seen composited over the real
   room via passthrough, not floating in a virtual void. Also renders
   as a plain 3D scene on a desktop browser so you can build/test
   before a headset is on site (drag to look around, click to select).
   ============================================================= */

import * as THREE from "three";

/* =============================================================
   PALETTE — kept consistent with the original kiosk design
   ============================================================= */

const PALETTE = {
  ink: "#0c1412",
  inkLight: "#16221e",
  glassBorder: "rgba(255,255,255,.16)",
  brass: "#c9a24a",
  teal: "#4fb59a",
  textWarm: "#f3efe6",
  textMuted: "#9fb0aa",
};

const FONT_DISPLAY = "Fraunces, Georgia, serif";
const FONT_BODY = "Manrope, Arial, sans-serif";

/* =============================================================
   HOTEL DATA
   One hotel: The Hestia, home of AIDEN. Its experiences fold in the
   strongest ideas from the earlier EcoSphere, Nexus and Elysium concepts.
   Kept deliberately short — guests learn by touching, not reading.
   ============================================================= */

const HOTEL = {
  name: "The Hestia", accent: "rgba(120,180,230,.55)",
  themes: "LUXURY · AI · HOSPITALITY",
  // 360° panorama of the lobby, shown around the guest on every page
  // (see 360° BACKDROP below). Image or video; until the file exists the
  // plain coloured space shows instead. Video: "videos/hestia-lobby-360.mp4"
  backdrop: "images/hestia-lobby-360.jpg",
  // Optional 360° view outside the hotel (the entrance / driveway), shown
  // behind the How-to-explore intro so it feels different from the lobby.
  introBackdrop: "images/hestia-arrival-360.jpg",
  // 360° view of the guest floor corridor, where the room doors are.
  floorBackdrop: "images/hestia-corridor-360.jpg",
  // Spins every space's 360° view (degrees) so the centre of the image is
  // straight ahead — where Gemini puts the main view. The lobby isn't affected.
  panoTurn: -90,
  // The artwork the rooms' Canvas Wall shows (and re-colours).
  canvasArt: "images/ecosphere-canvas.jpeg",
  // Extra places to walk to. Each gets a glowing circle (jump point) in its
  // own `color`. Until a spot's 360° image exists, it borrows the lobby view.
  spots: [
    { id: "reception", name: "Reception", icon: "🛎️", color: "#4fb59a", pano: "images/hestia-reception-360.jpg",
      line: "Reception. Check-in takes ten seconds here." },
    { id: "lounge", name: "Lounge", icon: "🍸", color: "#f0a04b", pano: "images/hestia-lounge-360.jpg",
      line: "The lounge. Take a seat." },
    { id: "pooldeck", name: "Sky Pool Deck", icon: "🏊", color: "#4fa8e8", pano: "images/hestia-pooldeck-360.jpg",
      line: "Fifty floors up. Mind the view." },
  ],
  // Each room is a door on the guest floor (`number` goes on its sign).
  // Inside: the room's 360° view (`pano`) if it exists, otherwise its photo,
  // and AIDEN says the tagline. Each highlight is a glowing pin to pinch:
  //   yaw / pitch — where the feature is in the 360° view, in degrees
  //                 (yaw 0 = straight ahead, + = right; pitch + = up)
  //   fx          — what happens: splash, cinema, leaves, stars, sauna,
  //                 steam, bell, tint, warm, sparkle — or "canvas", which
  //                 turns `surface` (a wall, screen or ceiling) into art
  //   line        — what AIDEN says (canvas: `lines`, one per pinch)
  //   image       — optional close-up photo, shown on a card above the pin
  images: [
    { src: "images/hestia-sky.png", label: "Sky Suite", icon: "🌃", number: "5001",
      pano: "images/hestia-sky-360.jpg",
      tagline: "Our grandest suite, all yours for the night.",
      highlights: [
        { name: "Plunge pool", icon: "🏊", yaw: -124, pitch: -13, fx: "splash",
          line: "Your own plunge pool, fifty floors up. Heated, of course." },
        { name: "Private cinema", icon: "🎬", yaw: 46, pitch: 3, fx: "cinema",
          line: "Your private cinema. Popcorn's on me." },
        { name: "Sky garden", icon: "🌿", yaw: -57, pitch: 6, fx: "leaves",
          line: "A garden in the sky. Breathe it in." },
        { name: "Canvas Ceiling", icon: "🖼️", yaw: 30, pitch: 24, fx: "canvas",
          surface: { ceiling: true, yaw: 0, distance: 1.6, above: 1.0, width: 2.2, depth: 1.2 },
          lines: ["Look up. Your ceiling, your art.", "Ocean calm.", "Golden hour.", "Neon nights.", "And back to the room."] },
      ] },
    { src: "images/hestia-celestial.png", label: "Celestial Suite", icon: "🔭", number: "5002",
      pano: "images/hestia-celestial-360.jpg",
      tagline: "Made for stargazers.",
      highlights: [
        { name: "Observatory", icon: "🔭", yaw: -84, pitch: 0, fx: "stars",
          line: "Tonight's sky, up close. Saturn's out." },
        { name: "Private sauna", icon: "🧖", yaw: 86, pitch: 1, fx: "sauna",
          line: "Your sauna's warming up." },
        { name: "Butler team", icon: "🛎️", yaw: 28, pitch: -6, fx: "bell",
          line: "Your butler team. Anything, any hour." },
        { name: "Canvas Screen", icon: "🖼️", yaw: -57, pitch: -16, fx: "canvas",
          surface: { yaw: -57, pitch: -2.5, width: 16, height: 13, crisp: true },
          lines: ["When the screen's off, it's art.", "Ocean calm.", "Golden hour.", "Neon nights.", "And back to the room."] },
      ] },
    { src: "images/hestia-horizon.png", label: "Horizon Suite", icon: "🛋️", number: "5003",
      pano: "images/hestia-horizon-360.jpg",
      tagline: "Space, and a view to match.",
      highlights: [
        { name: "City views", icon: "🌆", yaw: 44, pitch: 11, fx: "sparkle",
          line: "The whole city, all yours." },
        { name: "Steam room", icon: "♨️", yaw: -33, pitch: 3, fx: "steam",
          line: "Steam room's ready when you are." },
        { name: "Home theatre", icon: "🎞️", yaw: 74, pitch: -6, fx: "cinema",
          line: "Movie night? Lights down." },
        { name: "Canvas Wall", icon: "🖼️", yaw: -91, pitch: -4, fx: "canvas",
          surface: { yaw: -91, pitch: 18, width: 24, height: 38 },
          lines: ["Your walls, your art.", "Ocean calm.", "Golden hour.", "Neon nights.", "And back to the room."] },
      ] },
    { src: "images/hestia-aurora.png", label: "Aurora Room", icon: "🛁", number: "5004",
      pano: "images/hestia-aurora-360.jpg",
      tagline: "Quiet luxury, every facility included.",
      highlights: [
        { name: "Smart glass", icon: "✨", yaw: 86, pitch: 16, fx: "tint",
          line: "Smart glass. Privacy at a touch." },
        { name: "Soaking tub", icon: "🛁", yaw: 24, pitch: -8, fx: "splash",
          line: "Your bath is drawn. Just how you like it." },
        { name: "Heated marble", icon: "🔥", yaw: 2, pitch: -13, fx: "warm",
          line: "Heated marble. No cold feet here." },
        { name: "Canvas Wall", icon: "🖼️", yaw: -76, pitch: 2, fx: "canvas",
          surface: { yaw: -76, pitch: 21, width: 40, height: 30 },
          lines: ["Your walls, your art.", "Ocean calm.", "Golden hour.", "Neon nights.", "And back to the room."] },
      ] },
  ],
  // The hands-on objects, each placed in the space where it belongs.
  // `where`: "lobby", "floor" (guest floor), "room" (inside every room),
  // or a spot id above. `id` picks the object (see EXPERIENCE_OBJECTS);
  // each touch makes AIDEN say the next line.
  experience: [
    { id: "safari", name: "Hologram Safari", where: "lobby",
      lines: ["Meet a dinosaur.", "An elephant.", "A giraffe.", "A whale, indoors."] },
    { id: "concierge", name: "Hologram Concierge", where: "reception",
      lines: ["Your concierge, at your service."] },
    { id: "helix", name: "Helix", where: "lounge",
      lines: ["I remember you. Twenty-two degrees, jazz, and a flat white."] },
    { id: "pool", name: "Infinity Sky Pool", where: "pooldeck",
      lines: ["Fifty floors up. Fancy a swim?"] },
    { id: "spa", name: "Wellness Spa", where: "pooldeck",
      lines: ["Breathe in. And out."] },
    { id: "laundry", name: "WatchCycle", where: "floor",
      lines: ["Laundry's on. I'll tell you when it's done."], doneLine: "Your laundry's ready." },
    { id: "lighting", name: "Lighting", where: "room",
      lines: ["Lights down. Nice and calm.", "Golden hour.", "A little celebration, just for you.", "Back to normal."] },
  ],
};

/* =============================================================
   AIDEN — WHAT THE GUIDE SAYS
   Edit any line freely. Words in {curly brackets} are filled in
   automatically: {room}, {tagline}. The hint is what tapping AIDEN says.
   ============================================================= */

const AIDEN_LINES = {
  intro: "Hi, I'm AIDEN, your butler at The Hestia. Here's how to get around.",
  introHint: "Point at Step inside, then pinch your fingers together.",
  welcome: "Welcome to the lobby. Each glowing circle takes you somewhere new.",
  hub: "Where to next?",
  hubHint: "Pinch a glowing circle to go there. Turn around, there are more behind you.",
  floor: "Floor fifty. Pick a door, any door.",
  floorHint: "Pinch a door to step inside. The glowing circles lead elsewhere.",
  roomDetail: "The {room}. {tagline}",
  roomHint: "Look around the room. Pinch a glowing pin to try that feature.",
  roomAllSeen: "That's everything in this room. Head back to the corridor when you're ready.",
  spotHint: "Touch what's in front of you. The gold circle goes back to the lobby.",
};

function fillLine(line, vars = {}) {
  return line.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? "");
}

/* =============================================================
   RENDERER / SCENE / CAMERA
   ============================================================= */

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 100);
camera.position.set(0, 1.6, 0);

const userRig = new THREE.Group();
userRig.add(camera);
scene.add(userRig);

// Render AR slightly above the headset's default resolution so text and
// photos stay crisp. Drop this to 1.0 if the HoloLens starts to stutter.
const XR_RESOLUTION_SCALE = 1.25;
// Eye height the whole layout is designed around.
const EYE_HEIGHT = 1.6;

// The headset's floor estimate is often off (and guests vary in height,
// or sit down), so a moment after AR starts the rig is shifted to put the
// wearer's real eyes at EYE_HEIGHT — the panels then land at eye level
// for everyone. Waits a few frames so the camera holds a real head pose.
const RECENTER_DELAY_FRAMES = 5;
let recenterFramesLeft = 0;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
document.body.appendChild(renderer.domElement);

/* -------------------------------------------------------------
   ENTRY BUTTON
   Starts AR ourselves instead of via three.js's ARButton. ARButton
   always asks for "local-floor"; if the headset can't provide it,
   three.js fails silently and the HoloLens sits on the Edge logo
   forever. Here we check first and fall back to "local" (origin at
   the headset), lifting the rig so the floor-based layout still lands
   at eye level. Any failure is shown on the page instead of hanging.
   ------------------------------------------------------------- */

const arStatus = document.getElementById("arStatus");

function showARStatus(message) {
  if (!arStatus) return;
  arStatus.textContent = message;
  arStatus.hidden = !message;
}

async function startAR(button) {
  showARStatus("");
  unlockAudio();
  button.disabled = true;

  let session;
  try {
    session = await navigator.xr.requestSession("immersive-ar", { optionalFeatures: ["local-floor"] });
  } catch (err) {
    showARStatus("Couldn't start AR: " + (err?.message || err));
    button.disabled = false;
    return;
  }

  try {
    try {
      await session.requestReferenceSpace("local-floor");
      renderer.xr.setReferenceSpaceType("local-floor");
      userRig.position.y = 0;
    } catch {
      renderer.xr.setReferenceSpaceType("local");
      userRig.position.y = EYE_HEIGHT;
    }
    renderer.xr.setFramebufferScaleFactor(XR_RESOLUTION_SCALE);
    await renderer.xr.setSession(session);
    recenterFramesLeft = RECENTER_DELAY_FRAMES;
    button.textContent = "Stop AR";
    session.addEventListener("end", () => {
      button.textContent = "Start AR";
      userRig.position.y = 0;
    });
  } catch (err) {
    session.end().catch(() => {});
    showARStatus("AR started but the scene couldn't load: " + (err?.message || err));
  }
  button.disabled = false;
}

async function mountEntryButton() {
  // Always shown, so it's never a mystery where the button went — on a
  // device without AR it just says so instead of disappearing.
  const button = document.createElement("button");
  button.id = "ARButton";
  button.textContent = "Checking for AR…";
  button.disabled = true;
  document.body.appendChild(button);

  if (!window.isSecureContext) {
    button.textContent = "AR needs an https:// link";
    showARStatus("AR needs a secure https:// link — open the GitHub Pages address instead.");
    return;
  }
  // Phones get a look-around mode instead: the view turns with the phone.
  if (isPhone()) {
    mountMotionButton(button);
    return;
  }
  const arSupported =
    navigator.xr && (await navigator.xr.isSessionSupported("immersive-ar").catch(() => false));
  if (!arSupported) {
    button.textContent = "AR not supported on this device";
    console.info("Immersive AR isn't supported on this browser/device — running in desktop preview mode only.");
    return;
  }

  button.textContent = "Start AR";
  button.disabled = false;
  button.classList.add("ready");
  button.addEventListener("click", () => {
    const session = renderer.xr.getSession();
    if (session) session.end();
    else startAR(button);
  });
}

mountEntryButton();

// A script error inside AR leaves the headset frozen with no way to see
// what happened — drop back to the page and show the message instead.
window.addEventListener("error", (e) => {
  showARStatus("Something went wrong: " + e.message);
  renderer.xr.getSession()?.end().catch(() => {});
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  fitFov();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* =============================================================
   LIGHTING + ENVIRONMENT
   ============================================================= */

// The Experience's lighting/spa objects dim this; clearWorld restores it.
const AMBIENT_INTENSITY = 0.8;
const ambientLight = new THREE.HemisphereLight(0x3a4a45, 0x0c1412, AMBIENT_INTENSITY);
scene.add(ambientLight);
const sun = new THREE.DirectionalLight(0xcfe6df, 0.35);
sun.position.set(2, 4, 1);
scene.add(sun);

function makeSkyTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "#0a1210");
  grad.addColorStop(0.45, "#132420");
  grad.addColorStop(0.72, "#2a2a22");
  grad.addColorStop(1, "#07100e");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return new THREE.CanvasTexture(canvas);
}

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(40, 24, 24),
  new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false })
);
scene.add(sky);

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(12, 48),
  new THREE.MeshStandardMaterial({ color: 0x171e1c, roughness: 1 })
);
floor.rotation.x = -Math.PI / 2;
// Pure backdrop: draw it first and never let it hide panels in front of it
// (low panels were getting clipped by the floor in the desktop preview).
floor.renderOrder = -1;
floor.material.depthWrite = false;
scene.add(floor);

/* -------------------------------------------------------------
   STARFIELD + HORIZON GLOW
   Two small additions to keep the "afterhours" sky from reading as a
   flat, empty gradient: a scattering of static stars (sized/tinted at
   creation rather than animated per-frame — cheap, and still reads as
   varied rather than uniform), and a soft additive glow band near the
   horizon whose color re-tints to whichever hotel's accent is active,
   so the room itself feels tied to the space around it.
   ------------------------------------------------------------- */

function makeStarLayer(count, size, opacity) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2;
    // Bias toward the upper half of the sky so stars don't clutter the
    // horizon band or dip below eye level.
    const phi = Math.acos(Math.random()) * 0.92;
    const r = 30 + Math.random() * 4;
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) + 2;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xf3efe6, size, opacity, transparent: true, depthWrite: false, sizeAttenuation: true,
  });
  return new THREE.Points(geo, mat);
}

const starGroup = new THREE.Group();
starGroup.add(makeStarLayer(260, 0.05, 0.45));
starGroup.add(makeStarLayer(50, 0.09, 0.8));
scene.add(starGroup);

function makeHorizonGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(0.55, "rgba(255,255,255,0)");
  grad.addColorStop(0.72, "rgba(255,255,255,.55)");
  grad.addColorStop(0.86, "rgba(255,255,255,.15)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return new THREE.CanvasTexture(canvas);
}

const horizonGlow = new THREE.Mesh(
  new THREE.SphereGeometry(38, 24, 24),
  new THREE.MeshBasicMaterial({
    map: makeHorizonGlowTexture(),
    color: 0xc9a24a,
    transparent: true,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
);
scene.add(horizonGlow);

// Called whenever a hotel-specific scene builds, so the environment glow
// matches whatever's currently being explored; hotel selection resets it
// to the neutral brass default.
function setEnvironmentAccent(color) {
  horizonGlow.material.color.copy(color);
}

/* -------------------------------------------------------------
   360° BACKDROP — "stepping into the hotel"
   A panorama (image or video) wrapped all the way around the guest.
   Each scene picks one with setBackdrop(); if the file is missing or
   fails to load, the coloured space above shows instead.

   Files must be 360° "equirectangular" panoramas (2:1, e.g. 4096×2048
   JPG, or a 2:1 MP4). A normal flat photo will look stretched.

   On HoloLens the display can only ADD light, never block it — so the
   real room always shows through a little, and dark parts of the
   panorama look see-through. Bright, well-lit panoramas work best.
   ------------------------------------------------------------- */

// Set false to keep the real room visible in AR (backdrop only on desktop).
const BACKDROP_IN_AR = true;

const backdropGeometry = new THREE.SphereGeometry(30, 64, 32);
backdropGeometry.scale(-1, 1, 1); // view the sphere from the inside
const backdrop = new THREE.Mesh(
  backdropGeometry,
  new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, fog: false })
);
backdrop.position.y = EYE_HEIGHT;
backdrop.renderOrder = -2;
backdrop.visible = false;
scene.add(backdrop);

let backdropSrc = null;
let backdropReady = false;
let backdropVideo = null;

function isARSession() {
  const session = renderer.xr.getSession();
  return !!session && session.environmentBlendMode !== "opaque";
}

// Decides what background shows: the panorama when one is loaded (and
// allowed in AR), otherwise the coloured space on desktop and nothing
// (the real room) in AR.
function updateEnvironment() {
  const inAR = isARSession();
  const showBackdrop = backdropReady && (!inAR || BACKDROP_IN_AR);
  backdrop.visible = showBackdrop;
  const showSpace = !inAR && !showBackdrop;
  sky.visible = floor.visible = starGroup.visible = horizonGlow.visible = showSpace;
}

// `backdrop` in the hotel data is either "file.jpg" or
// { src: "file.mp4", turn: 90 } — `turn` spins it (degrees) so the
// right part of the panorama faces the guest at the start.
function setBackdrop(spec) {
  const src = typeof spec === "string" ? spec : spec?.src || null;
  backdrop.rotation.y = THREE.MathUtils.degToRad((typeof spec === "object" && spec?.turn) || 0);
  if (src === backdropSrc) return;
  backdropSrc = src;
  backdropReady = false;

  const oldMap = backdrop.material.map;
  backdrop.material.map = null;
  oldMap?.dispose();
  if (backdropVideo) {
    backdropVideo.pause();
    backdropVideo.removeAttribute("src");
    backdropVideo.load();
    backdropVideo = null;
  }
  updateEnvironment();
  if (!src) return;

  const apply = (texture) => {
    if (backdropSrc !== src) return texture.dispose(); // scene changed while loading
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy(); // keeps floor/ceiling crisp at grazing angles
    backdrop.material.map = texture;
    backdrop.material.needsUpdate = true;
    backdropReady = true;
    updateEnvironment();
  };

  if (/\.(mp4|webm|mov)$/i.test(src)) {
    const video = document.createElement("video");
    video.src = src;
    video.loop = true;
    video.muted = true; // browsers only autoplay muted video
    video.playsInline = true;
    video.crossOrigin = "anonymous";
    backdropVideo = video;
    video.addEventListener("loadeddata", () => apply(new THREE.VideoTexture(video)), { once: true });
    video.addEventListener("error", () => console.info("Backdrop video not found:", src), { once: true });
    video.play().catch(() => {}); // retried on the first click / AR start below
  } else {
    // Image editors save as .jpg, .jpeg or .png interchangeably — if the
    // exact name isn't there, try the same name with the other endings.
    const base = src.replace(/\.(jpe?g|png)$/i, "");
    const candidates = [src, ...[".jpg", ".jpeg", ".png"].map((ext) => base + ext).filter((c) => c !== src)];
    const tryNext = () => {
      const next = candidates.shift();
      if (!next) return console.info("Backdrop image not found:", src);
      new THREE.TextureLoader().load(next, apply, undefined, tryNext);
    };
    tryNext();
  }
}

// Autoplay can be blocked until the guest interacts — nudge it then.
function resumeBackdropVideo() {
  backdropVideo?.play().catch(() => {});
}
window.addEventListener("pointerdown", resumeBackdropVideo);

renderer.xr.addEventListener("sessionstart", () => {
  updateEnvironment();
  resumeBackdropVideo();
});
renderer.xr.addEventListener("sessionend", updateEnvironment);

/* =============================================================
   CANVAS PANEL HELPERS
   ============================================================= */

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(" ");
  let line = "";
  let lines = 1;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + " ";
    if (ctx.measureText(test).width > maxWidth && line) {
      if (lines === maxLines) {
        // Out of room — fill the last line as far as it goes, then "…".
        let last = line.trim();
        while (last.includes(" ") && ctx.measureText(last + "…").width > maxWidth) {
          last = last.slice(0, last.lastIndexOf(" "));
        }
        ctx.fillText(last + "…", x, y);
        return;
      }
      ctx.fillText(line.trim(), x, y);
      line = words[i] + " ";
      y += lineHeight;
      lines++;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, y);
}

function canvasToPlane(canvas, worldWidth, worldHeight) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const geo = new THREE.PlaneGeometry(worldWidth, worldHeight);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.canvas = canvas;
  mesh.userData.texture = texture;
  return mesh;
}

function refreshPanel(mesh, drawFn) {
  const ctx = mesh.userData.canvas.getContext("2d");
  ctx.clearRect(0, 0, mesh.userData.canvas.width, mesh.userData.canvas.height);
  drawFn(ctx);
  mesh.userData.texture.needsUpdate = true;
}

// Feature panels can optionally show a real photo instead of just an emoji
// glyph. Images load async, so this caches them and hands back null until
// the given src is ready — the caller re-draws once onReady fires.
const featureImageCache = {};
function getFeatureImage(src, onReady) {
  let img = featureImageCache[src];
  if (!img) {
    img = new Image();
    img.src = src;
    featureImageCache[src] = img;
  }
  if (img.complete && img.naturalWidth > 0) return img;
  img.addEventListener("load", onReady, { once: true });
  return null;
}

// Source photos are screen-captures and often carry a thin white border
// from however they were cropped. Rather than trust every file to be
// pixel-clean, sample slightly inside the image's own edges so any such
// border falls outside the visible area instead of showing up as a frame
// around the photo.
// Resize a photo plane to the image's own shape, as large as fits in
// maxW × maxH — so a photo is never stretched to fit a frame of a
// different shape (that stretching was making the room photos look soft).
function fitPlaneToImage(mesh, tex, maxW, maxH) {
  const aspect = tex.image.width / tex.image.height;
  const w = Math.min(maxW, maxH * aspect);
  const h = w / aspect;
  mesh.geometry.dispose();
  mesh.geometry = new THREE.PlaneGeometry(w, h);
  const pad = mesh.userData.hitPad;
  if (pad) {
    pad.geometry.dispose();
    pad.geometry = new THREE.PlaneGeometry(w + HIT_MARGIN * 2, h + HIT_MARGIN * 2);
  }
  return { w, h };
}

function cropTextureBorder(tex, margin = 0.035) {
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1 - margin * 2, 1 - margin * 2);
  tex.offset.set(margin, margin);
}

// Same border-trim, for images drawn straight into a canvas (cover-fit into
// a destination rect) rather than mapped onto a plane as a texture.
function drawImageCoverCropped(ctx, img, dx, dy, dw, dh, margin = 0.035) {
  const sx = img.width * margin, sy = img.height * margin;
  const sw = img.width * (1 - margin * 2), sh = img.height * (1 - margin * 2);
  const scale = Math.max(dw / sw, dh / sh);
  const drawW = sw * scale, drawH = sh * scale;
  ctx.drawImage(img, sx, sy, sw, sh, dx + (dw - drawW) / 2, dy + (dh - drawH) / 2, drawW, drawH);
}

function parseAccent(rgbaString) {
  const parts = rgbaString.match(/rgba?\(([^)]+)\)/)?.[1].split(",").map(Number);
  if (!parts) return new THREE.Color(0xc9a24a);
  const [r, g, b] = parts;
  return new THREE.Color(r / 255, g / 255, b / 255);
}

// Same HUD-corner-bracket language used on the feature panels, but as real
// geometry framing a flat plane (a loaded photo) instead of drawn into a
// canvas texture.
function makeCornerBrackets(width, height, color, armLength = 0.12) {
  const group = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.9 });
  const hw = width / 2, hh = height / 2;
  const corners = [
    [-hw, hh, 1, -1],
    [hw, hh, -1, -1],
    [-hw, -hh, 1, 1],
    [hw, -hh, -1, 1],
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    const points = [
      new THREE.Vector3(cx, cy + dy * armLength, 0.001),
      new THREE.Vector3(cx, cy, 0.001),
      new THREE.Vector3(cx + dx * armLength, cy, 0.001),
    ];
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), mat));
  });
  return group;
}

function drawButton(ctx, w, h, label, { selected = false, accent = PALETTE.teal, icon = "", plain = false } = {}) {
  ctx.clearRect(0, 0, w, h);

  // Plain = quiet navigation like Back / Exit AR: no outlined box, just the
  // words on a soft dark pill sized to the text, so they stay readable
  // over a bright 360° backdrop.
  if (plain) {
    const text = (icon ? icon + "  " : "") + label;
    ctx.font = `600 ${Math.floor(h * 0.3)}px ${FONT_BODY}`;
    const pillW = Math.min(w - 8, ctx.measureText(text).width + h * 0.6);
    const pillH = h * 0.62;
    ctx.fillStyle = "rgba(12,20,18,.72)";
    roundRect(ctx, (w - pillW) / 2, (h - pillH) / 2, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.textWarm;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 2);
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    return;
  }

  ctx.save();
  if (selected) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 26;
    const grad = ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, accent);
    grad.addColorStop(1, "rgba(255,255,255,.7)");
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = "rgba(255,255,255,.05)";
  }
  roundRect(ctx, 0, 0, w, h, h / 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = selected ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.18)";
  ctx.lineWidth = 3;
  roundRect(ctx, 3, 3, w - 6, h - 6, h / 2 - 3);
  ctx.stroke();

  ctx.fillStyle = selected ? PALETTE.ink : PALETTE.textWarm;
  ctx.font = `600 ${Math.floor(h * 0.28)}px ${FONT_BODY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText((icon ? icon + "  " : "") + label, w / 2, h / 2 + 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

function makeButton(label, opts = {}, worldWidth = 0.6, worldHeight = 0.18) {
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = 270;
  const ctx = canvas.getContext("2d");
  drawButton(ctx, canvas.width, canvas.height, label, opts);
  const mesh = canvasToPlane(canvas, worldWidth, worldHeight);
  // The see-through parts of the button shouldn't hide anything behind it.
  mesh.material.depthWrite = false;
  mesh.userData.label = label;
  mesh.userData.opts = opts;
  return mesh;
}

// Titles look like the hotel's own signage: brushed-gold lettering with a
// thin dark edge and a soft shadow — readable over a bright 360° view
// without a box behind it.
function drawTitlePanel(ctx, w, h, eyebrow, title, body) {
  ctx.clearRect(0, 0, w, h);
  ctx.textAlign = "center";

  // A soft, blurred shade behind the words (not a box) so the gold
  // still reads against a bright lobby.
  ctx.save();
  ctx.filter = "blur(28px)";
  ctx.fillStyle = "rgba(14,18,16,.5)";
  ctx.beginPath();
  ctx.ellipse(w / 2, h * 0.48, w * 0.3, h * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const shadow = (blur, alpha) => {
    ctx.shadowColor = `rgba(0,0,0,${alpha})`;
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = blur / 5;
  };

  // Eyebrow, spaced out between two short gold rules.
  ctx.font = `600 26px ${FONT_BODY}`;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "6px";
  shadow(10, 0.75);
  ctx.fillStyle = "#f3e6c4";
  ctx.fillText(eyebrow, w / 2, 58);
  const half = ctx.measureText(eyebrow).width / 2;
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(w / 2 - half - 90, 48, 60, 2);
  ctx.fillRect(w / 2 + half + 30, 48, 60, 2);

  // Title in brushed gold.
  ctx.font = `600 92px ${FONT_DISPLAY}`;
  const gold = ctx.createLinearGradient(0, 80, 0, 170);
  gold.addColorStop(0, "#fff6da");
  gold.addColorStop(0.5, "#ecc877");
  gold.addColorStop(1, "#b88a3a");
  shadow(22, 0.75);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(35,24,8,.75)";
  ctx.strokeText(title, w / 2, 158);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = gold;
  ctx.fillText(title, w / 2, 158);

  if (body) {
    // Long descriptions wrap onto a second line rather than shrinking.
    shadow(10, 0.8);
    ctx.fillStyle = PALETTE.textWarm;
    ctx.font = `34px ${FONT_BODY}`;
    wrapText(ctx, body, w / 2, 222, w - 80, 42, 2);
  }
  ctx.textAlign = "left";
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

// How many lines wrapText would need for `text` at the current font.
function countLines(ctx, text, maxWidth) {
  let line = "";
  let lines = 1;
  text.split(" ").forEach((word) => {
    const test = line + word + " ";
    if (ctx.measureText(test).width > maxWidth && line) {
      lines++;
      line = word + " ";
    } else {
      line = test;
    }
  });
  return lines;
}

// Every title panel is 1200×300 px, shown 2.4 m × 0.6 m.
function makeTitlePanel(eyebrow, title, body) {
  const c = document.createElement("canvas");
  c.width = 1200; c.height = 300;
  drawTitlePanel(c.getContext("2d"), c.width, c.height, eyebrow, title, body);
  return canvasToPlane(c, 2.4, 0.6);
}

/* =============================================================
   SOUND EFFECTS
   Tiny synthesized blips via Web Audio — no audio files to upload.
   Browsers only allow sound after a real click, so unlockAudio() is
   called from the Start AR button and the first desktop click.
   ============================================================= */

let audioCtx = null;
let audioUnlocked = false;

function unlockAudio() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!audioCtx && AudioCtor) audioCtx = new AudioCtor();
  audioCtx?.resume?.();
  audioUnlocked = true;
}

function tone(freq, delay, duration, volume) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(volume, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

let lastHoverSound = 0;
const sfx = {
  hover() {
    const now = performance.now();
    if (now - lastHoverSound < 120) return; // hand jitter shouldn't machine-gun ticks
    lastHoverSound = now;
    tone(1320, 0, 0.06, 0.035);
  },
  select() {
    tone(660, 0, 0.09, 0.08);
    tone(990, 0.06, 0.12, 0.06);
  },
  chime() {
    tone(784, 0, 0.4, 0.05);
    tone(1175, 0.12, 0.5, 0.04);
  },
  ding() { // concierge bell
    tone(1568, 0, 1.2, 0.07);
    tone(3136, 0, 0.6, 0.02);
  },
  ping() { // laundry done
    tone(880, 0, 0.15, 0.07);
    tone(1320, 0.15, 0.3, 0.07);
  },
  splash() {
    tone(520, 0, 0.12, 0.05);
    tone(380, 0.05, 0.2, 0.04);
    tone(260, 0.1, 0.3, 0.03);
  },
  calm() { // spa
    tone(220, 0, 2.5, 0.04);
    tone(330, 0.2, 2.5, 0.03);
    tone(440, 0.4, 2.5, 0.02);
  },
};

/* =============================================================
   INTERACTION SYSTEM
   ============================================================= */

const raycaster = new THREE.Raycaster();
let interactiveObjects = [];
let hitTargets = [];
let hovered = null;
let dwellStart = 0;
const DWELL_MS = 1200;

// Every flat button/card gets an invisible, slightly larger "hit pad", so a
// shaky hand ray that lands just off the edge still counts as a hit.
const HIT_MARGIN = 0.07;
const hitPadMaterial = new THREE.MeshBasicMaterial({ visible: false });

/* -------------------------------------------------------------
   IDLE TIMEOUT — a kiosk left untouched should reset itself back
   to the hotel's welcome hub rather than leaving whoever walks up
   next stranded deep in a stranger's room-detail or feature page.
   ------------------------------------------------------------- */

const IDLE_TIMEOUT_SECONDS = 60;
let lastActivityTime = 0;
let isAtHome = true;

function markActivity() {
  lastActivityTime = clock.elapsedTime;
}

const reticle = new THREE.Mesh(
  new THREE.RingGeometry(0.008, 0.014, 24),
  new THREE.MeshBasicMaterial({ color: 0xf8f5ed, transparent: true, opacity: 0.9, depthTest: false })
);
reticle.renderOrder = 999;
scene.add(reticle);

const dwellRing = new THREE.Mesh(
  new THREE.RingGeometry(0.016, 0.022, 24),
  new THREE.MeshBasicMaterial({ color: 0x8b6f3d, transparent: true, opacity: 0.95, depthTest: false })
);
dwellRing.renderOrder = 999;
dwellRing.visible = false;
scene.add(dwellRing);

function hitTargetFor(obj) {
  if (obj.userData.hitPad) return obj.userData.hitPad;
  if (obj.geometry?.type !== "PlaneGeometry") return obj;
  const { width, height } = obj.geometry.parameters;
  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(width + HIT_MARGIN * 2, height + HIT_MARGIN * 2),
    hitPadMaterial
  );
  pad.userData.owner = obj;
  obj.add(pad);
  obj.userData.hitPad = pad;
  return pad;
}

// AIDEN is always clickable, on every scene.
function setInteractive(list) {
  interactiveObjects = [...list, aiden.group];
  hitTargets = interactiveObjects.map(hitTargetFor);
}

// Raycast against the hit pads, but report the real object they belong to.
function pick() {
  // Hidden buttons (e.g. Exit AR outside a headset) shouldn't catch the ray.
  const hit = raycaster
    .intersectObjects(hitTargets, false)
    .find((h) => (h.object.userData.owner || h.object).visible);
  if (!hit) return null;
  const { object, point, distance } = hit;
  return { object: object.userData.owner || object, point, distance };
}

// Picks along the hand's smoothed pointer (see updatePointer), not the raw hand.
const _rayRotation = new THREE.Matrix4();
function pickFromController(controller) {
  const pointer = controller.userData.pointer;
  _rayRotation.identity().extractRotation(pointer.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(pointer.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(_rayRotation);
  return pick();
}

function fireSelect(mesh) {
  markActivity();
  if (mesh && typeof mesh.userData.onSelect === "function") {
    sfx.select();
    mesh.userData.onSelect();
  }
}

// The hand ray HoloLens reports shakes with every small hand movement, and
// the pinch itself nudges it off the button. So each hand's ray is drawn
// and aimed from a "pointer" that eases after the hand, and a pinch that
// lands just off a button still counts if that hand was on it a moment ago.
const RAY_SMOOTHING = 12; // higher follows the hand faster, but shakes more
const PINCH_GRACE_SECONDS = 0.4;

function updatePointer(controller, delta) {
  const pointer = controller.userData.pointer;
  const tracked = controller.userData.connected && controller.visible;
  pointer.visible = tracked;
  if (!tracked) {
    pointer.userData.snap = true; // jump straight to the hand when it's seen again
    return;
  }
  const k = pointer.userData.snap ? 1 : 1 - Math.exp(-RAY_SMOOTHING * delta);
  pointer.position.lerp(controller.position, k);
  pointer.quaternion.slerp(controller.quaternion, k);
  pointer.userData.snap = false;
  pointer.updateMatrixWorld(true);
}

// On HoloLens each tracked hand shows up as a "controller". A hand that
// leaves the sensors' view disconnects, and the render loop falls back to
// look-and-hold (gaze dwell) whenever no hand is currently tracked.
function setupController(index) {
  const controller = renderer.xr.getController(index);
  const pointer = new THREE.Group();
  pointer.userData.snap = true;
  controller.userData.pointer = pointer;

  const rayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, -5),
  ]);
  const ray = new THREE.Line(
    rayGeo,
    new THREE.LineBasicMaterial({ color: 0xf8f5ed, transparent: true, opacity: 0.5 })
  );
  ray.name = "ray";
  ray.scale.z = 0.4;
  pointer.add(ray);

  controller.addEventListener("connected", () => {
    controller.userData.connected = true;
    pointer.userData.snap = true;
  });
  controller.addEventListener("disconnected", () => {
    controller.userData.connected = false;
  });

  // Pick from where *this* hand points at the moment of the pinch, not
  // whatever either hand happened to be hovering on the last frame. If
  // the pinch knocked the ray off, use what this hand was just on.
  controller.addEventListener("selectstart", () => {
    markActivity();
    let target = pickFromController(controller)?.object;
    const { lastHover, lastHoverTime = -Infinity } = controller.userData;
    if (!target && clock.elapsedTime - lastHoverTime < PINCH_GRACE_SECONDS && interactiveObjects.includes(lastHover)) {
      target = lastHover;
    }
    if (target) fireSelect(target);
  });

  // Inside the rig, so hands stay lined up with the head when the rig is
  // lifted for the no-floor-tracking fallback.
  userRig.add(controller, pointer);
  return controller;
}

const controller0 = setupController(0);
const controller1 = setupController(1);

let isDragging = false;
let dragDistance = 0;
let lastX = 0, lastY = 0;
let yaw = 0, pitch = 0;
const mouseNDC = new THREE.Vector2(0, 0);

// Track the actual cursor position in normalized device coordinates
// so desktop clicks pick whatever is visually under the pointer —
// not just whatever's dead-center of the screen.
window.addEventListener("pointermove", (e) => {
  const rect = renderer.domElement.getBoundingClientRect();
  mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
});

renderer.domElement.addEventListener("pointerdown", (e) => {
  if (renderer.xr.isPresenting) return;
  markActivity();
  unlockAudio();
  isDragging = true;
  dragDistance = 0;
  lastX = e.clientX; lastY = e.clientY;
  hideDesktopHint();
});
window.addEventListener("pointerup", () => (isDragging = false));
window.addEventListener("pointermove", (e) => {
  if (!isDragging || renderer.xr.isPresenting) return;
  markActivity();
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  dragDistance += Math.abs(dx) + Math.abs(dy);
  // With the phone look-around on, turning the device is the only way to
  // turn: thumbs resting on a tablet's screen would otherwise spin the view.
  if (motionOn) return;
  yaw -= dx * 0.0025;
  pitch -= dy * 0.0025;
  pitch = Math.max(-1.2, Math.min(1.2, pitch));
});

renderer.domElement.addEventListener("click", (e) => {
  if (renderer.xr.isPresenting) return;
  if (dragDistance > 6) return; // that was a look-around drag, not a click
  // Pick where the click or tap landed: a finger on a phone doesn't
  // move a cursor there first, so `hovered` may be something else.
  const rect = renderer.domElement.getBoundingClientRect();
  mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseNDC.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
  raycaster.setFromCamera(mouseNDC, camera);
  const hit = pick();
  if (hit) fireSelect(hit.object);
});

/* =============================================================
   PHONE LOOK-AROUND
   On a phone or tablet, the view turns as the device turns, like
   looking through a window into the hotel. The circle in the middle
   works like the headset's gaze: hold it on a button to select it,
   or just tap. (Dragging turns the view only while this is off.)
   ============================================================= */

function isPhone() {
  return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // iPads report as a Mac
}

let motionOn = false;
let motionReading = null;
let motionStartHeading = null;
const _motionEuler = new THREE.Euler();
const _motionQ = new THREE.Quaternion();
const _screenQ = new THREE.Quaternion();
const _headingQ = new THREE.Quaternion();
// The phone's sensors describe its top edge; the camera looks out of its back.
const _backOfPhone = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
const _motionForward = new THREE.Vector3();

function onDeviceOrientation(e) {
  if (e.alpha == null) return;
  if (motionReading && Math.abs(e.alpha - motionReading.alpha) > 1) markActivity();
  motionReading = { alpha: e.alpha, beta: e.beta, gamma: e.gamma };
}

async function startMotionLook() {
  // iPhones ask the guest first, and only allow asking from a tap.
  const ask = window.DeviceOrientationEvent?.requestPermission;
  if (typeof ask === "function") {
    const answer = await ask.call(DeviceOrientationEvent).catch(() => "denied");
    if (answer !== "granted") {
      showARStatus("Motion access was declined. You can still drag to look around.");
      return false;
    }
  }
  showARStatus("");
  window.addEventListener("deviceorientation", onDeviceOrientation);
  motionOn = true;
  motionReading = null;
  motionStartHeading = null; // whichever way the phone faces becomes "forward"
  yaw = pitch = 0;
  return true;
}

function stopMotionLook() {
  window.removeEventListener("deviceorientation", onDeviceOrientation);
  motionOn = false;
  yaw = pitch = 0;
}

// How far the screen is turned from upright, in degrees. Safari's own
// `window.orientation` comes first: its `screen.orientation.angle` has
// not always agreed with the motion sensors in landscape.
function screenTurn() {
  const angle = typeof window.orientation === "number" ? window.orientation : screen.orientation?.angle ?? 0;
  return ((angle % 360) + 360) % 360;
}

// When an iPad or phone flips between portrait and landscape, the next
// view snaps into place instead of swinging round to it.
let motionSnap = true;
window.addEventListener("orientationchange", () => (motionSnap = true));
screen.orientation?.addEventListener?.("change", () => (motionSnap = true));

const MOTION_SMOOTHING = 18; // higher follows the device faster, but shakes more
const _motionTarget = new THREE.Quaternion();

// Points the camera the way the phone faces. Returns false until the
// first sensor reading arrives.
function applyMotionLook(delta) {
  if (!motionReading) return false;
  const rad = THREE.MathUtils.degToRad;
  _motionEuler.set(rad(motionReading.beta), rad(motionReading.alpha), -rad(motionReading.gamma), "YXZ");
  _motionQ.setFromEuler(_motionEuler)
    .multiply(_backOfPhone)
    .multiply(_screenQ.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -rad(screenTurn())));
  if (motionStartHeading === null) {
    _motionForward.set(0, 0, -1).applyQuaternion(_motionQ);
    motionStartHeading = Math.atan2(-_motionForward.x, -_motionForward.z);
    motionSnap = true;
  }
  _headingQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw - motionStartHeading);
  _motionTarget.multiplyQuaternions(_headingQ, _motionQ);
  // Ease toward the sensors' reading, which jitters slightly frame to frame.
  if (motionSnap) camera.quaternion.copy(_motionTarget);
  else camera.quaternion.slerp(_motionTarget, 1 - Math.exp(-MOTION_SMOOTHING * delta));
  motionSnap = false;
  return true;
}

// A wider view when the phone is upright, so it doesn't feel like a keyhole.
function fitFov() {
  camera.fov = motionOn && camera.aspect < 1 ? 80 : 60;
  camera.updateProjectionMatrix();
}

function mountMotionButton(button) {
  const lookLabel = "📱 Look around";
  button.textContent = lookLabel;
  button.disabled = false;
  button.classList.add("ready");
  const hint = document.getElementById("desktopHint");
  if (hint) hint.textContent = "Tap Look around, then turn with your phone · Tap a button to select";

  button.addEventListener("click", async () => {
    unlockAudio();
    markActivity();
    if (motionOn) {
      stopMotionLook();
      button.textContent = lookLabel;
      button.classList.add("ready");
    } else if (await startMotionLook()) {
      button.textContent = "Stop";
      button.classList.remove("ready");
      hideDesktopHint();
    }
    fitFov();
  });
}

/* =============================================================
   SCENE / STATE MANAGEMENT
   ============================================================= */

const worldGroup = new THREE.Group();
scene.add(worldGroup);

const fadePlane = new THREE.Mesh(
  new THREE.PlaneGeometry(4, 4),
  new THREE.MeshBasicMaterial({ color: 0x14211f, transparent: true, opacity: 0, depthTest: false })
);
fadePlane.renderOrder = 1000;
camera.add(fadePlane);
fadePlane.position.set(0, 0, -0.15);

let sceneCount = 0; // bumped on every scene change, so late async loads can tell they're stale

function clearWorld() {
  sceneCount++;
  worldGroup.userData.onFrame = null;
  backdrop.material.color.set(0xffffff); // undo any "lights down" from the last scene
  ambientLight.intensity = AMBIENT_INTENSITY;
  while (worldGroup.children.length) {
    const obj = worldGroup.children.pop();
    obj.traverse?.((n) => {
      if (n.userData?.texture) n.userData.texture.dispose();
      if (n.geometry) n.geometry.dispose?.();
      if (n.material) n.material.dispose?.();
    });
  }
}

// The fade is stepped from the main render loop (updateTransition) rather
// than window.requestAnimationFrame, which can pause while an immersive
// session is running — a transition that never finishes looks like a
// click that did nothing.
const FADE_SECONDS = 0.22;
let transition = null;

function navigate(buildFn) {
  if (transition?.phase === "out") {
    transition.buildFn = buildFn; // a second click mid-fade just changes the destination
    return;
  }
  transition = { phase: "out", t: 0, buildFn };
}

function updateTransition(delta) {
  if (!transition) return;
  transition.t += Math.min(delta, 0.05) / FADE_SECONDS;

  if (transition.phase === "out") {
    fadePlane.material.opacity = Math.min(1, transition.t);
    if (transition.t >= 1) {
      clearWorld();
      setInteractive([]);
      transition.buildFn();
      // Each new scene assumes a forward-facing view — reset any
      // desktop-preview look-around so nothing appears tilted.
      // (Not with the phone look-around: like a headset, the guest's
      // own turning sets the view.)
      if (!renderer.xr.isPresenting && !motionOn) {
        yaw = -THREE.MathUtils.degToRad(testLook.yaw);
        pitch = THREE.MathUtils.degToRad(testLook.pitch);
        testLook.yaw = testLook.pitch = 0; // only for the first scene
      }
      transition = { phase: "in", t: 0 };
    }
  } else {
    fadePlane.material.opacity = Math.max(0, 1 - transition.t);
    if (transition.t >= 1) transition = null;
  }
}

/* =============================================================
   AIDEN — FLOATING AI BUTLER
   A glowing orb that floats at the lower-left of your view, following
   gently as you turn. It speaks each scene's line aloud (the browser's
   built-in text-to-speech) with a matching speech bubble, and tapping
   it repeats the line or gives a hint. Lines live in AIDEN_LINES.
   ============================================================= */

let aidenVoice = null;

function pickAidenVoice() {
  const english = window.speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang));
  aidenVoice =
    english.find((v) => /natural/i.test(v.name) && /GB/i.test(v.lang)) ||
    english.find((v) => /natural/i.test(v.name)) ||
    english.find((v) => /GB/i.test(v.lang)) ||
    english[0] ||
    null;
}

if ("speechSynthesis" in window) {
  pickAidenVoice();
  window.speechSynthesis.onvoiceschanged = pickAidenVoice; // voices load async in most browsers
}

function createAiden() {
  const group = new THREE.Group();
  const orb = new THREE.Group();
  group.add(orb);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.028, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xbff3ff })
  );
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 24, 16),
    new THREE.MeshBasicMaterial({
      color: 0x4fc3e8, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.0025, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xc9a24a, transparent: true, opacity: 0.85 })
  );
  orb.add(core, shell, ring);

  // Generous invisible sphere so the small orb is easy to tap.
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), hitPadMaterial);
  hit.userData.owner = group;
  group.add(hit);
  group.userData.hitPad = hit;

  // The bubble doubles as captions for everything AIDEN says — the room
  // will be too loud to rely on the headset speakers alone.
  const bubbleCanvas = document.createElement("canvas");
  bubbleCanvas.width = 1200;
  bubbleCanvas.height = 400;
  const bubble = canvasToPlane(bubbleCanvas, 0.54, 0.18);
  bubble.position.set(0.35, 0, 0); // to the right of the orb, kept compact so it stays off to the side
  bubble.material.opacity = 0;
  bubble.material.depthWrite = false;
  bubble.visible = false;
  group.add(bubble);

  scene.add(group);

  let hint = "";
  let speaking = false;
  let bubbleUntil = 0;
  let placed = false;
  let currentUtterance = null;

  function drawBubble(text) {
    refreshPanel(bubble, (ctx) => {
      const w = 1200, h = 400;
      ctx.fillStyle = "rgba(12,20,18,.7)"; // see-through, so options behind still read
      roundRect(ctx, 4, 4, w - 8, h - 8, 28);
      ctx.fill();
      ctx.strokeStyle = "rgba(79,195,232,.6)";
      ctx.lineWidth = 3;
      roundRect(ctx, 4, 4, w - 8, h - 8, 28);
      ctx.stroke();

      ctx.fillStyle = PALETTE.brass;
      ctx.font = `600 28px ${FONT_BODY}`;
      ctx.fillText("AIDEN", 40, 56);

      // As large as possible while the whole line still fits in 6 rows.
      ctx.fillStyle = PALETTE.textWarm;
      let size = 56; // lines are short now, so they can be big on a small bubble
      ctx.font = `${size}px ${FONT_BODY}`;
      while (size > 28 && countLines(ctx, text, w - 80) * size * 1.25 > h - 100) {
        size -= 2;
        ctx.font = `${size}px ${FONT_BODY}`;
      }
      wrapText(ctx, text, 40, 96 + size, w - 80, Math.round(size * 1.25), 6);
    });
  }

  function speak(text) {
    if (!audioUnlocked || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    if (aidenVoice) utterance.voice = aidenVoice;
    utterance.lang = aidenVoice?.lang || "en-GB";
    currentUtterance = utterance;
    utterance.onstart = () => {
      if (currentUtterance === utterance) speaking = true;
    };
    // cancel() fires end/error on the line being replaced — ignore those.
    utterance.onend = utterance.onerror = () => {
      if (currentUtterance !== utterance) return;
      speaking = false;
      bubbleUntil = clock.elapsedTime + 2.5; // linger so slower readers can finish
    };
    window.speechSynthesis.speak(utterance);
  }

  // `nextHint` is what tapping the orb says; defaults to repeating the line.
  function say(text, nextHint) {
    hint = nextHint || text;
    drawBubble(text);
    sfx.chime();
    // Fallback timing for when speech is unavailable or blocked.
    bubbleUntil = clock.elapsedTime + 2.5 + text.split(/\s+/).length * 0.35;
    speak(text);
  }

  group.userData.onSelect = () => say(hint, hint);

  // Lower-left of view, ~1.3 m away — low enough to sit under the options,
  // high enough that the caption stays inside the HoloLens's narrow view.
  const offset = new THREE.Vector3(-0.42, -0.22, -1.3);
  const target = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  const camQuat = new THREE.Quaternion();

  function update(delta, t) {
    camera.getWorldPosition(camPos);
    camera.getWorldQuaternion(camQuat);
    target.copy(offset).applyQuaternion(camQuat).add(camPos);
    if (!placed) {
      group.position.copy(target);
      placed = true;
    } else {
      group.position.lerp(target, 1 - Math.exp(-delta * 2.5)); // lazy follow
    }
    group.lookAt(camPos);

    orb.position.y = Math.sin(t * 1.6) * 0.01;
    ring.rotation.x = t * 0.9;
    ring.rotation.y = t * 0.6;
    shell.scale.setScalar(speaking ? 1 + 0.18 * Math.abs(Math.sin(t * 9)) : 1 + 0.05 * Math.sin(t * 2));
    shell.material.opacity = speaking ? 0.45 : 0.28;

    // While the guest points at an option, the caption steps aside (fades
    // right down) so it never looks like it's in the way. The voice carries on.
    const pointingElsewhere = hovered && hovered !== group;
    const bubbleTarget = speaking || t < bubbleUntil ? (pointingElsewhere ? 0.12 : 1) : 0;
    bubble.material.opacity += (bubbleTarget - bubble.material.opacity) * Math.min(1, delta * 6);
    bubble.visible = bubble.material.opacity > 0.02;
  }

  return {
    group,
    say,
    update,
    snap: () => (placed = false), // jump straight into view (e.g. on AR start)
  };
}

const aiden = createAiden();

// Putting the headset on starts every guest at the How-to-explore intro,
// wherever they were in the desktop preview.
renderer.xr.addEventListener("sessionstart", () => {
  aiden.snap();
  navigate(() => buildIntro(HOTEL));
});

let exitARButton = null;
renderer.xr.addEventListener("sessionstart", () => {
  if (exitARButton) exitARButton.visible = true;
});
renderer.xr.addEventListener("sessionend", () => {
  if (exitARButton) exitARButton.visible = false;
});

/* =============================================================
   SCENES — WALKTHROUGH
   The intro is home: AR opens on it, and the idle timer returns
   there. From the lobby on, guests move by jump points.
   ============================================================= */

function makePlaceholderTexture(hotel, icon) {
  const canvas = document.createElement("canvas");
  canvas.width = 640; canvas.height = 400;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 640, 400);
  grad.addColorStop(0, hotel.accent);
  grad.addColorStop(1, "rgba(255,255,255,.5)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 640, 400);
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(30,40,40,.55)";
  ctx.font = "90px Arial";
  ctx.fillText(icon || "🏨", 320, 210);
  ctx.font = "700 20px Arial";
  ctx.fillText(hotel.name.toUpperCase(), 320, 260);
  ctx.textAlign = "left";
  return canvas;
}

/* =============================================================
   SCENE 0 — HOW TO EXPLORE (INTRO)
   The first thing every guest sees: three picture steps and one big
   Start button. Reopened from the lobby's "How to explore" button.
   ============================================================= */

const INTRO_STEPS = [
  { icon: "🤏", title: "Point & pinch", body: "Aim your hand at anything, then pinch your fingers to select it." },
  { ring: true, title: "Circles are places", body: "Pinch a glowing circle to walk there. Each colour is a different space." },
  { icon: "🤖", title: "Ask AIDEN", body: "Your butler floats beside you. Pinch AIDEN any time for a tip." },
];

function makeIntroPanel(hotel) {
  const w = 1400, h = 820;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");

  ctx.fillStyle = "rgba(12,20,18,.82)";
  roundRect(ctx, 0, 0, w, h, 44);
  ctx.fill();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `700 28px ${FONT_BODY}`;
  ctx.fillText(`${hotel.name.toUpperCase()}  ·  HOW TO EXPLORE`, w / 2, 78);
  ctx.fillStyle = PALETTE.textWarm;
  ctx.font = `400 66px ${FONT_DISPLAY}`;
  ctx.fillText("Welcome. Here's how it works.", w / 2, 160);

  const colW = w / INTRO_STEPS.length;
  INTRO_STEPS.forEach((step, i) => {
    const cx = colW * i + colW / 2;

    // Numbered badge
    ctx.fillStyle = PALETTE.brass;
    ctx.beginPath();
    ctx.arc(cx - 95, 250, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 28px ${FONT_BODY}`;
    ctx.fillText(String(i + 1), cx - 95, 260);

    if (step.ring) {
      // A mini jump point, in the space colours, so it's recognisable later.
      ["#4fb59a", "#c9a24a", "#e58fb4"].forEach((col, k) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 9;
        ctx.shadowColor = col;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.ellipse(cx - 60 + k * 60, 360, 44, 16, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
      ctx.shadowBlur = 0;
      ctx.shadowColor = "transparent";
    } else {
      ctx.fillStyle = PALETTE.textWarm;
      ctx.font = "130px Arial";
      ctx.fillText(step.icon, cx, 400);
    }

    ctx.fillStyle = PALETTE.textWarm;
    ctx.font = `700 42px ${FONT_BODY}`;
    ctx.fillText(step.title, cx, 500);
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = `32px ${FONT_BODY}`;
    wrapText(ctx, step.body, cx, 560, colW - 70, 42, 3);
  });

  ctx.fillStyle = PALETTE.brass;
  ctx.font = `600 30px ${FONT_BODY}`;
  ctx.fillText("Look around — there's something in every direction.", w / 2, 760);
  ctx.textAlign = "left";

  return canvasToPlane(c, 1.75, 1.025);
}

function buildIntro(hotel) {
  isAtHome = true; // the idle reset brings the next guest back here
  setEnvironmentAccent(parseAccent(hotel.accent));
  // Outside the hotel, not in the lobby: the arrival view if it exists,
  // otherwise no 360° view at all (the real room in AR, starry space on a
  // laptop). Pressing Start is then the moment of stepping inside.
  setBackdropOr(hotel.introBackdrop, null, hotel.introTurn ?? hotel.panoTurn);
  new Image().src = hotel.backdrop; // fetch the lobby now, so it's ready the moment they step in

  const panel = makeIntroPanel(hotel);
  panel.position.set(0, 1.85, -2.3); // y-range [1.34, 2.36]
  worldGroup.add(panel);

  const start = makeButton("Step inside  →", { selected: true, accent: PALETTE.brass }, 0.7, 0.2);
  start.position.set(0, 1.08, -1.9);
  start.userData.onSelect = () => navigate(() => buildHotelHub(hotel, { welcome: true }));
  worldGroup.add(start);

  setInteractive([start]);
  aiden.say(AIDEN_LINES.intro, AIDEN_LINES.introHint);
}

/* =============================================================
   SCENE 1 — THE LOBBY
   Just the hotel's name up top. Every way out is a jump point:
   The Rooms and Experience in front, the other spaces around you.
   ============================================================= */

function buildHotelHub(hotel, { welcome = false } = {}) {
  isAtHome = false; // a guest left standing here still resets to the intro
  setEnvironmentAccent(parseAccent(hotel.accent));
  setBackdrop(hotel.backdrop);

  // Hung further back and larger, like a sign on the lobby wall rather
  // than a panel floating in front of the guest.
  const intro = makeTitlePanel(hotel.themes, hotel.name);
  intro.position.set(0, 2.6, -3.4);
  intro.scale.setScalar(1.35);
  worldGroup.add(intro);

  const interactive = [];

  const help = makeButton("ⓘ  How to explore", { plain: true }, 0.6, 0.15);
  help.position.set(0, 0.95, -1.6);
  help.userData.onSelect = () => navigate(() => buildIntro(hotel));
  worldGroup.add(help);
  interactive.push(help);

  // The page's Stop AR button can't be seen inside the headset, so offer
  // a way out in the scene itself. Only shown while in AR.
  exitARButton = makeButton("✕  Exit AR", { plain: true }, 0.6, 0.15);
  exitARButton.position.set(0, 0.75, -1.6);
  exitARButton.visible = renderer.xr.isPresenting;
  exitARButton.userData.onSelect = () => renderer.xr.getSession()?.end();
  worldGroup.add(exitARButton);
  interactive.push(exitARButton);

  // Guest Floor and Reception front-left/right; the rest to the sides.
  addSpaceNav(hotel, "lobby", [-35, 35, 100, -100, 140, -140], JUMP_RADIUS, interactive);
  // The lobby's showpiece waits behind the guest, a reason to turn around.
  addExperiences(hotel, "lobby", [180, 150, -150], interactive);

  setInteractive(interactive);
  aiden.say(welcome ? AIDEN_LINES.welcome : AIDEN_LINES.hub, AIDEN_LINES.hubHint);
}

/* =============================================================
   JUMP POINTS — MOVING BETWEEN SPACES
   A glowing circle on the floor with a beam of light, a floating icon
   and a "GO TO" tag, all in that space's own colour. Pinching it fades
   to that space, like stepping across the room in Street View.
   ============================================================= */

const JUMP_RADIUS = 1.8;

// Every space a guest can walk to, in priority order (the first ones get
// the most visible spots). Colours keep each space recognisable.
function spaceList(hotel) {
  return [
    { id: "lobby", name: "Lobby", icon: "🏛️", color: "#c9a24a",
      go: () => buildHotelHub(hotel) },
    { id: "floor", name: "Guest Floor", icon: "🚪", color: "#e58fb4",
      go: () => buildGuestFloor(hotel) },
    ...(hotel.spots || []).map((spot) => ({
      id: spot.id, name: spot.name, icon: spot.icon || "📍", color: spot.color || "#78b4e6",
      go: () => buildSpot(hotel, spot),
    })),
  ];
}

// Shows `pano` if its file exists, otherwise `fallback` (the lobby), so a
// space is usable before its own 360° image has been made. Ignored if the
// guest has already moved on by the time the check comes back.
function setBackdropOr(pano, fallback, turn = 0) {
  if (!pano) return setBackdrop(fallback);
  const scene = sceneCount;
  findPano(pano).then((found) => {
    if (scene === sceneCount) setBackdrop(found ? { src: found, turn } : fallback);
  });
}

// Resolves to the first of name.jpg / .jpeg / .png that exists, or null.
const panoCheckCache = new Map();
function findPano(src) {
  if (!panoCheckCache.has(src)) {
    const base = src.replace(/\.(jpe?g|png)$/i, "");
    const candidates = [src, ...[".jpg", ".jpeg", ".png"].map((ext) => base + ext).filter((c) => c !== src)];
    panoCheckCache.set(src, (async () => {
      for (const c of candidates) {
        try {
          if ((await fetch(c, { method: "HEAD" })).ok) return c;
        } catch { /* try the next one */ }
      }
      return null;
    })());
  }
  return panoCheckCache.get(src);
}

function makeJumpTag(name, color) {
  const c = document.createElement("canvas");
  c.width = 720; c.height = 190;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(12,20,18,.86)";
  roundRect(ctx, 6, 6, 708, 178, 40);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  roundRect(ctx, 6, 6, 708, 178, 40);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = `800 30px ${FONT_BODY}`;
  ctx.fillText("G O   T O   →", 360, 64);
  let size = 64;
  ctx.font = `400 ${size}px ${FONT_DISPLAY}`;
  const width = ctx.measureText(name).width;
  if (width > 640) size = Math.floor((size * 640) / width);
  ctx.font = `400 ${size}px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText(name, 360, 145);
  ctx.textAlign = "left";
  return canvasToPlane(c, 0.56, 0.148);
}

function makeJumpPoint(space) {
  const group = new THREE.Group();
  const color = new THREE.Color(space.color);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.022, 8, 64), glowMaterial(color, 0.95));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.02;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), glowMaterial(color, 0.2));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.1, 48, 1, true), glowMaterial(color, 0.08));
  beam.position.y = 0.55;
  group.add(ring, disc, beam);

  // Big floating icon — readable from across the room, even when the
  // floor ring is below the headset's field of view.
  const icon = makeEmojiSprite(space.icon, 0.26);
  icon.position.y = 1.62;
  group.add(icon);

  const tag = makeJumpTag(space.name, space.color);
  tag.position.y = 1.32;
  group.add(tag);
  group.userData.hoverTarget = tag;

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.8, 12), hitPadMaterial);
  hit.position.y = 0.9;
  hit.userData.owner = group;
  group.add(hit);
  group.userData.hitPad = hit;

  const phase = Math.random() * Math.PI * 2;
  group.userData.pulse = (t) => {
    const wave = Math.sin(t * 2.5 + phase);
    const s = 1 + wave * 0.06;
    ring.scale.set(s, s, 1);
    beam.material.opacity = 0.06 + (wave + 1) * 0.03;
    icon.position.y = 1.62 + Math.sin(t * 1.6 + phase) * 0.03;
  };
  return group;
}

// Puts a jump point for every space except `currentId` at the given
// angles (degrees; 0 = straight ahead, positive = to the right).
function addSpaceNav(hotel, currentId, angles, radius, interactive) {
  const spaces = spaceList(hotel).filter((s) => s.id !== currentId);
  const markers = spaces.slice(0, angles.length).map((space, i) => {
    const angle = THREE.MathUtils.degToRad(angles[i]);
    const marker = makeJumpPoint(space);
    marker.position.set(Math.sin(angle) * radius, 0, -Math.cos(angle) * radius);
    marker.lookAt(0, 0, 0);
    marker.userData.onSelect = () => navigate(space.go);
    worldGroup.add(marker);
    interactive.push(marker);
    return marker;
  });
  const previous = worldGroup.userData.onFrame;
  worldGroup.userData.onFrame = (delta, t) => {
    previous?.(delta, t);
    markers.forEach((m) => m.userData.pulse(t));
  };
}

function buildSpot(hotel, spot) {
  isAtHome = false;
  setEnvironmentAccent(parseAccent(hotel.accent));
  setBackdropOr(spot.pano, hotel.backdrop, spot.turn ?? hotel.panoTurn);

  const interactive = [];
  // This space's hands-on objects up front; the ways onward to the sides.
  const here = hotel.experience.filter((item) => item.where === spot.id).length;
  addExperiences(hotel, spot.id, here === 1 ? [0] : [-30, 30, 0], interactive);
  addSpaceNav(hotel, spot.id, [-90, 90, -140, 140, 180], JUMP_RADIUS, interactive);

  setInteractive(interactive);
  aiden.say(spot.line || spot.name, AIDEN_LINES.spotHint);
}

/* =============================================================
   SCENE 2a — THE GUEST FLOOR
   A curve of room doors. Look at one and it eases ajar with warm
   light spilling out; pinch it and it swings open and you step in.
   ============================================================= */

const DOOR_RADIUS = 2.3;
const DOOR_W = 0.9, DOOR_H = 2.05;

// Nameplate on the door at eye level, so it's inside the headset's view.
function makeDoorSign(room) {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 170;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(12,20,18,.9)";
  roundRect(ctx, 4, 4, 632, 162, 30);
  ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  roundRect(ctx, 4, 4, 632, 162, 30);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `700 34px ${FONT_BODY}`;
  ctx.fillText(`${room.icon || "🛏️"}  ${room.number || ""}`.trim(), 320, 60);
  let size = 56;
  ctx.font = `400 ${size}px ${FONT_DISPLAY}`;
  const width = ctx.measureText(room.label).width;
  if (width > 580) size = Math.floor((size * 580) / width);
  ctx.font = `400 ${size}px ${FONT_DISPLAY}`;
  ctx.fillStyle = PALETTE.textWarm;
  ctx.fillText(room.label, 320, 135);
  ctx.textAlign = "left";
  const sign = canvasToPlane(c, 0.66, 0.175);
  sign.material.depthWrite = false;
  return sign;
}

function makeDoor(room) {
  const group = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.6, roughness: 0.35 });
  // Light oak rather than dark wood: on HoloLens, dark surfaces look see-through.
  const oak = new THREE.MeshStandardMaterial({ color: 0xd8c09c, metalness: 0.05, roughness: 0.7 });

  const jambGeo = new THREE.BoxGeometry(0.07, DOOR_H + 0.07, 0.12);
  const jambL = new THREE.Mesh(jambGeo, brass);
  jambL.position.set(-DOOR_W / 2 - 0.035, (DOOR_H + 0.07) / 2, 0);
  const jambR = new THREE.Mesh(jambGeo, brass);
  jambR.position.set(DOOR_W / 2 + 0.035, (DOOR_H + 0.07) / 2, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.14, 0.07, 0.12), brass);
  lintel.position.set(0, DOOR_H + 0.035, 0);
  group.add(jambL, jambR, lintel);

  // Warm light from inside the room, revealed as the door swings away.
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_W, DOOR_H), glowMaterial(0xffd9a0, 0));
  glow.position.set(0, DOOR_H / 2, -0.03);
  group.add(glow);

  // Keycard light beside the handle: red while locked, green once opened.
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff5050 }));
  led.position.set(DOOR_W / 2 + 0.035, 1.15, 0.07);
  group.add(led);

  // The door leaf hinges on its left edge and swings inward (away from you).
  const hinge = new THREE.Group();
  hinge.position.set(-DOOR_W / 2, 0, 0);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W, DOOR_H, 0.045), oak);
  leaf.position.set(DOOR_W / 2, DOOR_H / 2, 0);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.05), brass);
  handle.position.set(DOOR_W - 0.1, 1.0, 0.05);
  const sign = makeDoorSign(room);
  sign.position.set(DOOR_W / 2, 1.5, 0.026);
  hinge.add(leaf, handle, sign);
  group.add(hinge);
  group.userData.hoverTarget = sign;

  const hit = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.2, DOOR_H + 0.1, 0.3), hitPadMaterial);
  hit.position.y = (DOOR_H + 0.1) / 2;
  hit.userData.owner = group;
  group.add(hit);
  group.userData.hitPad = hit;

  let opening = false;
  let openTime = 0;
  let swing = 0;
  group.userData.onSelect = () => {
    if (opening) return;
    opening = true;
    led.material.color.set(0x50ff8a);
    sfx.chime();
  };
  group.userData.update = (delta) => {
    // Ajar while looked at, wide open once chosen.
    const target = opening ? 1.35 : hovered === group ? 0.3 : 0;
    swing += (target - swing) * Math.min(1, delta * (opening ? 4 : 6));
    hinge.rotation.y = swing;
    glow.material.opacity = 0.85 * Math.min(1, swing / 0.5);
    if (opening && (openTime += delta) > 0.55) {
      opening = false; // only step through once
      openTime = -Infinity;
      group.userData.enter?.();
    }
  };
  return group;
}

function buildGuestFloor(hotel) {
  isAtHome = false;
  setEnvironmentAccent(parseAccent(hotel.accent));
  setBackdropOr(hotel.floorBackdrop, hotel.backdrop, hotel.panoTurn);

  const interactive = [];
  const doors = [];
  const count = hotel.images.length;
  hotel.images.forEach((room, i) => {
    const angle = THREE.MathUtils.degToRad((i - (count - 1) / 2) * 32);
    const door = makeDoor(room);
    door.position.set(Math.sin(angle) * DOOR_RADIUS, 0, -Math.cos(angle) * DOOR_RADIUS);
    door.lookAt(0, 0, 0);
    door.userData.enter = () => navigate(() => buildRoomDetail(hotel, room));
    worldGroup.add(door);
    interactive.push(door);
    doors.push(door);
  });
  worldGroup.userData.onFrame = (delta) => doors.forEach((door) => door.userData.update(delta));

  // Doors fill the front; the laundry and the ways onward are to the sides.
  addExperiences(hotel, "floor", [90, -90], interactive);
  addSpaceNav(hotel, "floor", [-95, 140, -140, 180], JUMP_RADIUS, interactive);

  setInteractive(interactive);
  aiden.say(AIDEN_LINES.floor, AIDEN_LINES.floorHint);
}

/* =============================================================
   ROOM HOTSPOTS
   Each room feature is a glowing pin floating over where it appears
   in the room's 360° view (`yaw`/`pitch` in the room's highlights).
   Pinch one: AIDEN says its line and the room reacts — lights dim for
   the cinema, a splash for the pool, leaves for the garden. Pins you
   have tried turn teal. An optional `image` opens a close-up card.
   ============================================================= */

const HOTSPOT_RADIUS = 2.2;
const rand = (a, b) => a + Math.random() * (b - a);

// Shortest angle between two headings, in degrees.
const angleGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

// Particle bursts and timed glows the hotspot effects are built from.
function makeRoomFx() {
  const live = [];
  let dimUntil = 0;
  let now = 0;

  function particles({ at, color, count = 30, spread = 0.25, velocity, gravity = 0, size = 0.03, life = 1.6 }) {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = at.x + rand(-spread, spread);
      positions[i * 3 + 1] = at.y + rand(-spread, spread);
      positions[i * 3 + 2] = at.z + rand(-spread, spread);
      const v = velocity();
      velocities.set([v.x, v.y, v.z], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({
      color, size, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    worldGroup.add(points);
    live.push({ obj: points, age: 0, life, step(delta) {
      const pos = geo.attributes.position;
      for (let j = 0; j < count; j++) {
        velocities[j * 3 + 1] -= gravity * delta;
        pos.setXYZ(j, pos.getX(j) + velocities[j * 3] * delta, pos.getY(j) + velocities[j * 3 + 1] * delta, pos.getZ(j) + velocities[j * 3 + 2] * delta);
      }
      pos.needsUpdate = true;
      points.material.opacity = Math.max(0, 1 - this.age / life);
    } });
  }

  // A soft glowing panel at `at`, facing the guest, that fades in and out.
  function glow({ at, color, width = 1.0, height = 0.6, life = 4, flicker = false, peak = 0.5 }) {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glowMaterial(color, 0));
    plane.position.copy(at);
    plane.lookAt(0, EYE_HEIGHT, 0);
    worldGroup.add(plane);
    live.push({ obj: plane, age: 0, life, step() {
      const envelope = Math.min(1, this.age / 0.4, (life - this.age) / 0.6);
      plane.material.opacity = peak * Math.max(0, envelope) * (flicker ? rand(0.6, 1) : 1);
    } });
  }

  return {
    particles,
    glow,
    dim(seconds) { dimUntil = now + seconds; },
    update(delta) {
      now += delta;
      // "Lights down" darkens the 360° room view itself, then brings it back.
      const target = now < dimUntil ? 0.35 : 1;
      const c = backdrop.material.color;
      c.setScalar(c.r + (target - c.r) * Math.min(1, delta * 3));
      for (let i = live.length - 1; i >= 0; i--) {
        const fx = live[i];
        fx.age += delta;
        fx.step(delta);
        if (fx.age > fx.life) {
          worldGroup.remove(fx.obj);
          fx.obj.geometry.dispose();
          fx.obj.material.dispose();
          live.splice(i, 1);
        }
      }
    },
  };
}

// What each `fx` does when its pin is pinched. `at` is the pin's position.
const HOTSPOT_FX = {
  splash(at, fx) {
    sfx.splash();
    fx.particles({ at, color: 0x7fd4ff, count: 50, spread: 0.15, gravity: 2.2, life: 1.3,
      velocity: () => ({ x: rand(-0.5, 0.5), y: rand(0.6, 1.3), z: rand(-0.5, 0.5) }) });
  },
  cinema(at, fx) {
    sfx.calm();
    fx.dim(6);
    fx.glow({ at, color: 0x9fc4ff, width: 1.1, height: 0.62, life: 6, flicker: true, peak: 0.45 });
  },
  leaves(at, fx) {
    sfx.chime();
    fx.particles({ at: at.clone().add(new THREE.Vector3(0, 0.6, 0)), color: 0x7fd36a, count: 40, spread: 0.6, size: 0.04, life: 3.5,
      velocity: () => ({ x: rand(-0.15, 0.15), y: rand(-0.35, -0.15), z: rand(-0.15, 0.15) }) });
  },
  stars(at, fx) {
    sfx.chime();
    fx.dim(5);
    fx.particles({ at: new THREE.Vector3(0, EYE_HEIGHT + 1.4, 0), color: 0xffffff, count: 160, spread: 2.6, size: 0.035, life: 5,
      velocity: () => ({ x: rand(-0.02, 0.02), y: rand(-0.02, 0.02), z: rand(-0.02, 0.02) }) });
  },
  sauna(at, fx) {
    sfx.calm();
    fx.glow({ at, color: 0xff9a50, width: 0.8, height: 0.8, life: 4, peak: 0.35 });
    fx.particles({ at, color: 0xffd2a8, count: 50, spread: 0.3, size: 0.05, life: 3,
      velocity: () => ({ x: rand(-0.08, 0.08), y: rand(0.15, 0.35), z: rand(-0.08, 0.08) }) });
  },
  steam(at, fx) {
    sfx.calm();
    fx.particles({ at, color: 0xe8f4ff, count: 60, spread: 0.35, size: 0.06, life: 3,
      velocity: () => ({ x: rand(-0.08, 0.08), y: rand(0.15, 0.35), z: rand(-0.08, 0.08) }) });
  },
  bell(at, fx) {
    sfx.ding();
    fx.particles({ at, color: 0xffd98a, count: 40, spread: 0.05, life: 1,
      velocity: () => ({ x: rand(-0.7, 0.7), y: rand(-0.7, 0.7), z: rand(-0.7, 0.7) }) });
  },
  tint(at, fx) {
    sfx.chime();
    fx.glow({ at, color: 0x6fa8ff, width: 1.4, height: 1.0, life: 4, peak: 0.4 });
  },
  warm(at, fx) {
    sfx.calm();
    fx.glow({ at, color: 0xff7a3a, width: 0.9, height: 0.5, life: 4, peak: 0.4 });
    fx.particles({ at, color: 0xffa060, count: 30, spread: 0.35, life: 2,
      velocity: () => ({ x: 0, y: rand(0.1, 0.3), z: 0 }) });
  },
  sparkle(at, fx) {
    sfx.chime();
    fx.particles({ at, color: 0xffe0a0, count: 80, spread: 0.7, size: 0.035, life: 2.5,
      velocity: () => ({ x: rand(-0.05, 0.05), y: rand(-0.05, 0.05), z: rand(-0.05, 0.05) }) });
  },
};

function makeHotspotPin(feature) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 48), glowMaterial(0xc9a24a, 0.95));
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.12, 40),
    new THREE.MeshBasicMaterial({ color: 0x0c1412, transparent: true, opacity: 0.7, depthWrite: false })
  );
  const icon = makeEmojiSprite(feature.icon || "✨", 0.17);
  icon.position.z = 0.01;
  group.add(disc, ring, icon);

  const tag = makeLabel(feature.name, 0.4);
  tag.position.y = -0.22;
  group.add(tag);
  group.userData.hoverTarget = tag;

  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8), hitPadMaterial);
  hit.userData.owner = group;
  group.add(hit);
  group.userData.hitPad = hit;

  const phase = Math.random() * Math.PI * 2;
  group.userData.pulse = (t) => {
    const s = 1 + Math.sin(t * 3 + phase) * 0.08;
    ring.scale.set(s, s, 1);
  };
  group.userData.markVisited = () => ring.material.color.set(0x4fb59a);
  return group;
}

/* -------------------------------------------------------------
   CANVAS WALL — the room's own wall (or screen, or ceiling) turns
   into artwork. Each pinch: the painting, then the same painting
   re-coloured (ocean, golden hour, neon), then back to the real wall.
   Soft edges and slow fades so it looks projected onto the surface.
------------------------------------------------------------- */

const CANVAS_LOOKS = [
  "plain", // the painting as it is
  { from: "#1f6fa8", to: "#3fc0cf", alpha: 0.55 }, // ocean
  { from: "#e08a3c", to: "#f6d48a", alpha: 0.5 },  // golden hour
  { from: "#c2187a", to: "#18c8e8", alpha: 0.6 },  // neon
  "off",
];

function makeCanvasSurface(surface, artSrc) {
  const D = 2.6; // a little behind the pins, so they stay in front
  let width, height;
  const group = new THREE.Group();
  const yaw = THREE.MathUtils.degToRad(surface.yaw);
  group.rotation.y = -yaw;

  if (surface.ceiling) {
    // A flat panel overhead: `distance` ahead of the guest, `above` eye height.
    width = surface.width; height = surface.depth;
    group.position.set(0, EYE_HEIGHT + surface.above, 0);
  } else {
    // A panel facing the guest, sized to cover `width` × `height` degrees.
    width = 2 * D * Math.tan(THREE.MathUtils.degToRad(surface.width / 2));
    height = 2 * D * Math.tan(THREE.MathUtils.degToRad(surface.height / 2));
    group.position.set(0, EYE_HEIGHT, 0);
  }

  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = Math.round((1024 * height) / width);
  const panel = canvasToPlane(c, width, height);
  panel.material.opacity = 0;
  panel.material.depthWrite = false;
  if (surface.ceiling) {
    panel.rotation.x = Math.PI / 2; // face down at the guest
    panel.position.set(0, 0, -surface.distance);
  } else {
    const p = THREE.MathUtils.degToRad(surface.pitch);
    panel.position.set(0, Math.sin(p) * D, -Math.cos(p) * D);
    panel.lookAt(0, 0, 0);
  }
  group.add(panel);
  worldGroup.add(group);

  function draw(look) {
    refreshPanel(panel, (ctx) => {
      const W = c.width, H = c.height;
      const img = getFeatureImage(artSrc, () => look === current && pending === null && draw(look));
      if (img) drawImageCoverCropped(ctx, img, 0, 0, W, H);
      else { ctx.fillStyle = "#3a5a58"; ctx.fillRect(0, 0, W, H); }
      if (typeof look === "object") {
        ctx.globalCompositeOperation = "color";
        ctx.globalAlpha = look.alpha;
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, look.from);
        g.addColorStop(1, look.to);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      // Feather the edges (screens keep a crisp edge).
      if (!surface.crisp) {
        const f = Math.round(Math.min(W, H) * 0.06);
        const mask = document.createElement("canvas");
        mask.width = W; mask.height = H;
        const m = mask.getContext("2d");
        m.filter = `blur(${f / 2}px)`;
        m.fillStyle = "#fff";
        m.fillRect(f, f, W - 2 * f, H - 2 * f);
        ctx.globalCompositeOperation = "destination-in";
        ctx.drawImage(mask, 0, 0);
      }
      ctx.globalCompositeOperation = "source-over";
    });
  }

  let step = -1;
  let current = "off";
  let pending = null;
  return {
    center: () => panel.getWorldPosition(new THREE.Vector3()),
    size: Math.max(width, height),
    next() {
      step = (step + 1) % CANVAS_LOOKS.length;
      pending = CANVAS_LOOKS[step];
      return step;
    },
    update(delta) {
      const mat = panel.material;
      if (pending !== null && mat.opacity < 0.02) {
        current = pending;
        pending = null;
        if (current !== "off") draw(current);
      }
      const target = pending !== null || current === "off" ? 0 : 0.95;
      mat.opacity += (target - mat.opacity) * Math.min(1, delta * 4);
      panel.visible = mat.opacity > 0.01;
    },
  };
}

// A close-up photo card above the pin, for features that have an `image`.
function makeHotspotCard(feature) {
  const card = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.42),
    new THREE.MeshBasicMaterial({ color: 0xd7dcda, transparent: true, opacity: 0 })
  );
  new THREE.TextureLoader().load(feature.image, (tex) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    fitPlaneToImage(card, tex, 0.62, 0.42);
    card.material.map = tex;
    card.material.color.set(0xffffff);
    card.material.needsUpdate = true;
  });
  return card;
}

// Places the room's feature pins and wires up their effects. Returns the
// headings (degrees) the pins occupy, so other objects can avoid them.
function addRoomHotspots(room, inside, interactive, fx) {
  const features = (room.highlights || []).filter((f) => typeof f === "object");
  const pins = [];
  const cards = [];
  let openCard = null;
  const visited = new Set();

  const surfaces = [];
  const yaws = [];
  features.forEach((f, i) => {
    // Inside the room's 360° view, each pin sits over its feature;
    // with only the photo, they line up in a row beneath it instead.
    const yaw = inside && f.yaw != null ? f.yaw : (i - (features.length - 1) / 2) * 26;
    const pitch = inside && f.pitch != null ? f.pitch : -12;
    const y = THREE.MathUtils.degToRad(yaw), p = THREE.MathUtils.degToRad(pitch);
    yaws.push(yaw);

    // Canvas Wall: the artwork appears on the room's own surface.
    let surface = null;
    if (f.fx === "canvas") {
      const spec = inside && f.surface ? f.surface : { yaw: 0, pitch: 18, width: 40, height: 24 };
      surface = makeCanvasSurface(spec, f.art || HOTEL.canvasArt);
      surfaces.push(surface);
      yaws.push(spec.yaw);
    }

    const pin = makeHotspotPin(f);
    pin.position.set(
      Math.sin(y) * Math.cos(p) * HOTSPOT_RADIUS,
      EYE_HEIGHT + Math.sin(p) * HOTSPOT_RADIUS,
      -Math.cos(y) * Math.cos(p) * HOTSPOT_RADIUS
    );
    pin.lookAt(0, EYE_HEIGHT, 0);

    let card = null;
    pin.userData.onSelect = () => {
      let line = f.line || f.name;
      if (surface) {
        const step = surface.next();
        line = f.lines?.[step] || line;
        sfx.chime();
        fx.particles({ at: surface.center(), color: 0xf3d48a, count: 60, spread: surface.size / 2, size: 0.03, life: 1.4,
          velocity: () => ({ x: rand(-0.04, 0.04), y: rand(0.02, 0.1), z: rand(-0.04, 0.04) }) });
      } else {
        HOTSPOT_FX[f.fx]?.(pin.position.clone(), fx);
      }
      pin.userData.markVisited();
      const firstTime = !visited.has(f);
      visited.add(f);
      const done = firstTime && visited.size === features.length && features.length > 1;
      aiden.say(done ? `${line} ${AIDEN_LINES.roomAllSeen}` : line);

      if (f.image) {
        if (openCard && openCard !== card) openCard.visible = false;
        if (!card) {
          card = makeHotspotCard(f);
          card.position.set(0, 0.42, 0.02);
          pin.add(card);
          cards.push(card);
        }
        card.visible = openCard !== card || !card.visible;
        openCard = card.visible ? card : null;
      }
    };
    worldGroup.add(pin);
    interactive.push(pin);
    pins.push(pin);
  });

  // Cards fade in once their photo has arrived.
  const previous = worldGroup.userData.onFrame;
  worldGroup.userData.onFrame = (delta, t) => {
    previous?.(delta, t);
    pins.forEach((pin) => pin.userData.pulse(t));
    surfaces.forEach((s) => s.update(delta));
    cards.forEach((card) => {
      if (card.material.map) card.material.opacity = Math.min(1, card.material.opacity + delta * 3);
    });
  };
  return yaws;
}

/* =============================================================
   SCENE 2b — ROOM DETAIL
   Behind each door. With the room's 360° view you stand inside it;
   until that exists, its photo hangs in front of you instead. Its
   features are pins to pinch (see ROOM HOTSPOTS), plus the in-room
   objects to play with, and AIDEN says the tagline.
   ============================================================= */

function buildRoomDetail(hotel, room) {
  isAtHome = false;
  const accentColor = parseAccent(hotel.accent);
  setEnvironmentAccent(accentColor);

  const glow = new THREE.PointLight(0xc9a24a, 1.1, 6, 2);
  glow.color.copy(accentColor);
  glow.position.set(0, 2.4, -2.0);
  worldGroup.add(glow);

  // The camera's vertical FOV is 60° (±30° from dead ahead), so everything
  // here stays within roughly ±25°.
  const title = canvasToPlane(
    (() => {
      const c = document.createElement("canvas");
      c.width = 1200; c.height = 240;
      drawTitlePanel(c.getContext("2d"), c.width, c.height, hotel.name.toUpperCase() + " · ROOM", room.label, null);
      return c;
    })(),
    2.0, 0.42
  );
  title.position.set(0, 2.35, -2.3); // y-range [2.14, 2.56]
  worldGroup.add(title);

  // Photo fits within 1.6 × 0.76 m at its own shape: y-range at most
  // [1.30, 2.06] — clear of the title above and the chips below.
  const PHOTO_MAX_W = 1.6, PHOTO_MAX_H = 0.76;
  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(PHOTO_MAX_W, PHOTO_MAX_H),
    new THREE.MeshBasicMaterial({ color: 0xd7dcda })
  );
  photo.position.set(0, 1.68, -2.0);
  worldGroup.add(photo);

  let photoBrackets = null;
  let insidePano = false;
  function frameWithBrackets(w, h) {
    if (photoBrackets) worldGroup.remove(photoBrackets);
    photoBrackets = makeCornerBrackets(w, h, PALETTE.brass, 0.09);
    photoBrackets.position.copy(photo.position);
    photoBrackets.visible = !insidePano;
    worldGroup.add(photoBrackets);
  }
  frameWithBrackets(PHOTO_MAX_W, PHOTO_MAX_H);

  // Stand inside the room if its 360° view exists — then the photo isn't
  // needed. Otherwise keep the lobby view with the photo in front.
  const scene = sceneCount;
  const roomReady = (room.pano ? findPano(room.pano) : Promise.resolve(null)).then((found) => {
    if (scene !== sceneCount) return false; // guest already left the room
    setBackdrop(found ? { src: found, turn: room.turn ?? hotel.panoTurn } : hotel.backdrop);
    insidePano = !!found;
    photo.visible = !insidePano;
    photoBrackets.visible = !insidePano;
    return insidePano;
  });

  const loader = new THREE.TextureLoader();
  loader.load(
    room.src,
    (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      cropTextureBorder(tex);
      const { w, h } = fitPlaneToImage(photo, tex, PHOTO_MAX_W, PHOTO_MAX_H);
      frameWithBrackets(w, h);
      photo.material.map = tex;
      photo.material.color.set(0xffffff);
      photo.material.needsUpdate = true;
    },
    undefined,
    () => {
      const tex = new THREE.CanvasTexture(makePlaceholderTexture(hotel, room.icon));
      photo.material.map = tex;
      photo.material.color.set(0xffffff);
      photo.material.needsUpdate = true;
    }
  );

  const backBtn = makeButton("🚪  Back to the corridor", { plain: true }, 0.62, 0.17);
  backBtn.position.set(0, 0.71, -1.4); // ~30-35° below forward, clear of the pins above
  backBtn.userData.onSelect = () => navigate(() => buildGuestFloor(hotel));
  worldGroup.add(backBtn);
  setInteractive([backBtn]);
  aiden.say(fillLine(AIDEN_LINES.roomDetail, { room: room.label, tagline: room.tagline || "" }), AIDEN_LINES.roomHint);

  // Once we know whether we're inside the 360° view, place the feature
  // pins, then the smart-room objects (walls, lighting) wherever no pin is.
  roomReady.then((inside) => {
    if (scene !== sceneCount) return;
    const fx = makeRoomFx();
    worldGroup.userData.onFrame = (delta) => fx.update(delta);
    const interactive = [backBtn];
    const pinYaws = addRoomHotspots(room, inside, interactive, fx);
    const free = [-62, 62, -110, 110, -150, 150, 180].filter((a) => pinYaws.every((y) => angleGap(a, y) >= 30));
    addExperiences(hotel, "room", free, interactive);
    setInteractive(interactive);
  });
}

/* =============================================================
   HANDS-ON OBJECTS — PLACED THROUGH THE SPACES
   Each space has its own few (HOTEL.experience `where`). Touch one and
   it does something; AIDEN adds one short line. Each object is built
   from simple shapes for now, so any of them can later be swapped for
   a real 3D model.
   ============================================================= */

const EXPERIENCE_RADIUS = 1.6;

function makeLabel(text, worldWidth = 0.46) {
  const c = document.createElement("canvas");
  c.width = 640; c.height = 110;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "rgba(12,20,18,.78)";
  roundRect(ctx, 4, 4, 632, 102, 51);
  ctx.fill();
  ctx.strokeStyle = "rgba(201,162,74,.6)";
  ctx.lineWidth = 3;
  roundRect(ctx, 4, 4, 632, 102, 51);
  ctx.stroke();
  ctx.fillStyle = PALETTE.textWarm;
  ctx.font = `600 46px ${FONT_BODY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 320, 58);
  return canvasToPlane(c, worldWidth, (worldWidth * 110) / 640);
}

// An emoji drawn onto a sprite (always faces the viewer). With a tint it
// becomes a hologram: recoloured, scanlined and additively blended.
function makeEmojiSprite(emoji, size, tint) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.font = "200px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(emoji, 128, 140);
  if (tint) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(0,0,0,.35)";
    for (let y = 0; y < 256; y += 5) ctx.fillRect(0, y, 256, 2);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture, transparent: true, depthWrite: false,
      blending: tint ? THREE.AdditiveBlending : THREE.NormalBlending,
    })
  );
  sprite.scale.setScalar(size);
  sprite.userData.texture = texture;
  return sprite;
}

function glowMaterial(color, opacity = 0.35) {
  return new THREE.MeshBasicMaterial({
    color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false,
  });
}

// A slim plinth so table-height objects don't float in mid-air.
function addPedestal(group, height) {
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.21, height, 32),
    new THREE.MeshStandardMaterial({ color: 0x3a4a46, metalness: 0.3, roughness: 0.6 })
  );
  plinth.position.y = height / 2;
  const trim = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.006, 8, 48),
    new THREE.MeshBasicMaterial({ color: 0xc9a24a })
  );
  trim.rotation.x = Math.PI / 2;
  trim.position.y = height;
  group.add(plinth, trim);
}

const worldPos = (obj) => obj.getWorldPosition(new THREE.Vector3());

// Each maker builds one object in its group's local space (+z faces the
// guest, y is height above the floor) and returns:
//   centerY / hitRadius — where the invisible touch target sits
//   labelY              — height of the name tag
//   onTap(step)         — what happens on the step-th touch (0, 1, 2…);
//                         return a string to have AIDEN say that instead
//   update(delta, t)    — optional per-frame animation
const EXPERIENCE_OBJECTS = {
  lighting(group, fx) {
    const stand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.02, 1.35, 12),
      new THREE.MeshStandardMaterial({ color: 0x8a8070, metalness: 0.6, roughness: 0.4 })
    );
    stand.position.y = 0.675;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), glowMaterial(0xffd27a, 0.3));
    bulb.position.y = halo.position.y = 1.42;
    group.add(stand, bulb, halo);

    // One mode per touch: [colour, how dim the room gets 0–1, party?]
    const modes = [
      [0x3a5cff, 0.7, false],
      [0xffa040, 0, false],
      [0xff66cc, 0, true],
      [0xfff1d0, 0, false],
    ];

    return {
      centerY: 1.42, hitRadius: 0.25, labelY: 1.68,
      onTap(step) {
        const [color, dim, party] = modes[step % modes.length];
        bulb.material.color.set(color);
        halo.material.color.set(color);
        fx.setMood(color, dim);
        if (party) {
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            fx.burst(
              new THREE.Vector3(Math.sin(a) * 1.2, 1.2 + Math.random() * 0.8, -Math.cos(a) * 1.2),
              new THREE.Color().setHSL(i / 8, 0.8, 0.6)
            );
          }
        }
      },
      update(delta, t) {
        halo.scale.setScalar(1 + 0.08 * Math.sin(t * 2));
      },
    };
  },

  safari(group, fx) {
    addPedestal(group, 0.755);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.16, 0.05, 32),
      new THREE.MeshStandardMaterial({ color: 0x1d2a2a, metalness: 0.7, roughness: 0.3 })
    );
    base.position.y = 0.78;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.006, 8, 48), new THREE.MeshBasicMaterial({ color: 0x5adcff }));
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.806;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.13, 0.7, 32, 1, true), glowMaterial(0x5adcff, 0.06));
    beam.position.y = 1.16;
    group.add(base, rim, beam);

    const animals = ["🦕", "🐘", "🦒", "🐋"];
    let holo = null;
    let grow = 0;

    return {
      centerY: 1.15, hitRadius: 0.35, labelY: 1.65,
      onTap(step) {
        if (holo) {
          group.remove(holo);
          holo.material.dispose();
          holo.userData.texture.dispose();
        }
        holo = makeEmojiSprite(animals[step % animals.length], 0.6, "rgba(90,220,255,.75)");
        holo.position.y = 1.25;
        holo.scale.setScalar(0.001);
        group.add(holo);
        grow = 0;
        beam.material.opacity = 0.2;
        fx.burst(worldPos(rim), new THREE.Color(0x5adcff));
      },
      update(delta, t) {
        beam.material.opacity = Math.max(holo ? 0.12 : 0.06, beam.material.opacity - delta * 0.1);
        if (!holo) return;
        grow = Math.min(1, grow + delta * 2);
        holo.scale.setScalar(Math.max(0.001, 0.6 * (1 - Math.pow(1 - grow, 3))));
        holo.position.y = 1.25 + Math.sin(t * 1.5) * 0.02;
        holo.material.opacity = 0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7); // flicker
      },
    };
  },

  pool(group, fx) {
    addPedestal(group, 0.9);
    const model = new THREE.Group();
    model.position.y = 0.95;
    model.rotation.x = 0.45; // tip the water toward the guest
    const basin = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.06, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xd8d2c4, roughness: 0.6 })
    );
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(0.64, 0.36),
      new THREE.MeshBasicMaterial({ color: 0x2fb8d8, transparent: true, opacity: 0.85 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.031;
    model.add(basin, water);
    group.add(model);

    const ripples = [];
    function addRipple(x, y, delay) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.012, 0.018, 32),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })
      );
      ring.position.set(x, y, 0.002);
      ring.userData.life = -delay;
      ring.visible = false;
      water.add(ring);
      ripples.push(ring);
    }
    let nextIdleRipple = 0;

    return {
      centerY: 0.98, hitRadius: 0.38, labelY: 1.24,
      onTap() {
        const x = (Math.random() - 0.5) * 0.3, y = (Math.random() - 0.5) * 0.15;
        for (let i = 0; i < 3; i++) addRipple(x, y, i * 0.25);
        fx.burst(worldPos(water), new THREE.Color(0x8fe3f5));
        sfx.splash();
      },
      update(delta) {
        nextIdleRipple -= delta;
        if (nextIdleRipple <= 0) {
          nextIdleRipple = 2.5;
          addRipple((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.2, 0);
        }
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          const life = (r.userData.life += delta);
          r.visible = life > 0;
          if (life <= 0) continue;
          r.scale.setScalar(1 + life * 6);
          r.material.opacity = Math.max(0, 0.9 * (1 - life / 1.4));
          if (life > 1.4) {
            water.remove(r);
            r.geometry.dispose();
            r.material.dispose();
            ripples.splice(i, 1);
          }
        }
      },
    };
  },

  helix(group, fx) {
    const helix = new THREE.Group();
    helix.position.y = 1.35;
    const sphereGeo = new THREE.SphereGeometry(0.018, 12, 8);
    const matA = new THREE.MeshBasicMaterial({ color: 0x5adcff });
    const matB = new THREE.MeshBasicMaterial({ color: 0xc9a24a });
    const rungMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const y = -0.3 + (0.6 * i) / (steps - 1);
      const a = i * 0.55;
      const p1 = new THREE.Vector3(Math.cos(a) * 0.09, y, Math.sin(a) * 0.09);
      const p2 = new THREE.Vector3(-p1.x, y, -p1.z);
      const s1 = new THREE.Mesh(sphereGeo, matA);
      s1.position.copy(p1);
      const s2 = new THREE.Mesh(sphereGeo, matB);
      s2.position.copy(p2);
      helix.add(s1, s2, new THREE.Line(new THREE.BufferGeometry().setFromPoints([p1, p2]), rungMat));
    }
    group.add(helix);

    // What the room "remembers" — pops out and orbits on touch.
    const memories = ["🌡️", "🎵", "☕"].map((emoji, i) => {
      const s = makeEmojiSprite(emoji, 0.12);
      s.visible = false;
      s.userData.phase = (i / 3) * Math.PI * 2;
      group.add(s);
      return s;
    });
    let spin = 0;
    let spread = 0;

    return {
      centerY: 1.35, hitRadius: 0.35, labelY: 1.76,
      onTap() {
        spin = 1;
        spread = 0;
        memories.forEach((m) => (m.visible = true));
        fx.burst(worldPos(helix), new THREE.Color(0x5adcff));
      },
      update(delta, t) {
        spin = Math.max(0, spin - delta * 0.5);
        helix.rotation.y += delta * (0.4 + spin * 6);
        spread = Math.min(1, spread + delta * 1.5);
        memories.forEach((m) => {
          if (!m.visible) return;
          const a = t * 0.8 + m.userData.phase;
          m.position.set(Math.cos(a) * 0.25 * spread, 1.35 + Math.sin(a * 2) * 0.06, Math.sin(a) * 0.25 * spread);
        });
      },
    };
  },

  laundry(group, fx, item) {
    const dialY = 1.35;
    const track = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.17, 64),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15 })
    );
    track.position.y = dialY;
    const progress = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.17, 64, 1, 0, 0.0001), new THREE.MeshBasicMaterial({ color: 0x4fb59a }));
    progress.position.set(0, dialY, 0.002);
    const shirt = makeEmojiSprite("👕", 0.11);
    shirt.position.set(0, dialY + 0.035, 0.01);
    const readoutCanvas = document.createElement("canvas");
    readoutCanvas.width = 256; readoutCanvas.height = 96;
    const readout = canvasToPlane(readoutCanvas, 0.14, 0.0525);
    readout.position.set(0, dialY - 0.065, 0.004);
    group.add(track, progress, shirt, readout);

    const CYCLE_SECONDS = 10;
    let remaining = 0;
    let shownSecond = -1;
    function drawReadout(text) {
      refreshPanel(readout, (ctx) => {
        ctx.fillStyle = PALETTE.textWarm;
        ctx.font = `700 64px ${FONT_BODY}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 128, 52);
      });
    }
    drawReadout(`0:${CYCLE_SECONDS}`);

    return {
      centerY: dialY, hitRadius: 0.25, labelY: 1.6,
      onTap() {
        if (remaining > 0) return `Still spinning. ${Math.ceil(remaining)} seconds to go.`;
        remaining = CYCLE_SECONDS;
      },
      update(delta) {
        if (remaining <= 0) return;
        remaining = Math.max(0, remaining - delta);
        const len = Math.max(0.0001, (1 - remaining / CYCLE_SECONDS) * Math.PI * 2);
        progress.geometry.dispose();
        progress.geometry = new THREE.RingGeometry(0.14, 0.17, 64, 1, Math.PI / 2 - len, len); // fills clockwise from the top
        const sec = Math.ceil(remaining);
        if (sec !== shownSecond) {
          shownSecond = sec;
          drawReadout(`0:${String(sec).padStart(2, "0")}`);
        }
        if (remaining === 0) {
          sfx.ping();
          fx.burst(worldPos(progress), new THREE.Color(0x4fb59a));
          if (item.doneLine) fx.say(item.doneLine);
        }
      },
    };
  },

  concierge(group, fx) {
    addPedestal(group, 0.94);
    const brass = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.85, roughness: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.025, 32), brass);
    base.position.y = 0.952;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    dome.position.y = 0.964;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), brass);
    knob.position.y = 1.07;
    group.add(base, dome, knob);

    // A wireframe hologram host who appears beside the bell.
    const holoMat = new THREE.MeshBasicMaterial({
      color: 0x5adcff, wireframe: true, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const figure = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 12), holoMat);
    body.position.y = 0.2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), holoMat);
    head.position.y = 0.42;
    figure.add(body, head);
    figure.position.set(0.3, 0.98, 0);
    figure.visible = false;
    group.add(figure);

    const SHOW_SECONDS = 5;
    let press = 0;
    let show = 0;

    return {
      centerY: 1.02, hitRadius: 0.3, labelY: 1.52,
      onTap() {
        press = 1;
        show = SHOW_SECONDS;
        sfx.ding();
      },
      update(delta, t) {
        press = Math.max(0, press - delta * 5);
        dome.position.y = 0.964 - press * 0.012;
        knob.position.y = 1.07 - press * 0.012;
        show = Math.max(0, show - delta);
        figure.visible = show > 0;
        figure.scale.setScalar(Math.max(0.001, Math.min(1, show * 2, (SHOW_SECONDS - show) * 3)));
        figure.rotation.y = t * 0.6;
        holoMat.opacity = 0.5 + 0.2 * Math.sin(t * 17);
      },
    };
  },

  spa(group, fx) {
    addPedestal(group, 0.92);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9a948a, roughness: 0.9 });
    [[0.11, 0.945], [0.085, 1.0], [0.06, 1.045]].forEach(([r, y]) => {
      const stone = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), stoneMat);
      stone.scale.y = 0.4;
      stone.position.y = y;
      group.add(stone);
    });

    // A ring that swells and shrinks on an 8-second breath.
    const breath = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.004, 8, 64), glowMaterial(0x9fe8d8, 0));
    breath.rotation.x = Math.PI / 2;
    breath.position.y = 1.0;
    group.add(breath);

    const mistCount = 60;
    const mistPos = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.25;
      mistPos[i * 3] = Math.cos(a) * r;
      mistPos[i * 3 + 1] = 1.0 + Math.random() * 0.6;
      mistPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute("position", new THREE.BufferAttribute(mistPos, 3));
    const mistMat = new THREE.PointsMaterial({ color: 0xdff7f2, size: 0.03, transparent: true, opacity: 0, depthWrite: false });
    group.add(new THREE.Points(mistGeo, mistMat));

    const CALM_SECONDS = 12;
    let calm = 0;

    return {
      centerY: 1.0, hitRadius: 0.3, labelY: 1.3,
      onTap() {
        calm = CALM_SECONDS;
        fx.setMood(0x9fe8d8, 0.35);
        sfx.calm();
      },
      update(delta, t) {
        calm = Math.max(0, calm - delta);
        const on = Math.min(1, calm);
        const breathe = 0.5 + 0.5 * Math.sin((t * Math.PI * 2) / 8);
        breath.scale.setScalar(0.8 + breathe * 0.9);
        breath.material.opacity = on * 0.7;
        mistMat.opacity = on * 0.45;
        if (on > 0) {
          const p = mistGeo.attributes.position;
          for (let i = 0; i < mistCount; i++) {
            let y = p.getY(i) + delta * 0.08;
            if (y > 1.6) y = 1.0;
            p.setY(i, y);
          }
          p.needsUpdate = true;
        }
      },
    };
  },
};

// Places this space's hands-on objects (HOTEL.experience items whose
// `where` matches) at the given angles — degrees, 0 = straight ahead,
// positive = right — plus the mood light and sparkles they share.
function addExperiences(hotel, where, angles, interactive) {
  const items = hotel.experience
    .filter((item) => item.where === where && EXPERIENCE_OBJECTS[item.id])
    .slice(0, angles.length);
  if (!items.length) return;

  const baseMood = new THREE.Color(0xc9a24a);
  const mood = { color: baseMood.clone(), target: baseMood.clone(), dim: 0, targetDim: 0 };

  const roomLight = new THREE.PointLight(0xc9a24a, 1.2, 6, 2);
  roomLight.position.set(0, 2.2, 0);
  worldGroup.add(roomLight);

  // Drifting embers fill the space and take on the room's current mood.
  const emberCount = 60;
  const emberPositions = new Float32Array(emberCount * 3);
  const emberSpeeds = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    const r = 0.6 + Math.random() * 1.8;
    const a = Math.random() * Math.PI * 2;
    emberPositions[i * 3] = Math.cos(a) * r;
    emberPositions[i * 3 + 1] = 0.3 + Math.random() * 2.2;
    emberPositions[i * 3 + 2] = Math.sin(a) * r;
    emberSpeeds[i] = 0.05 + Math.random() * 0.08;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3));
  const emberMat = new THREE.PointsMaterial({ color: baseMood, size: 0.02, transparent: true, opacity: 0.35, depthWrite: false });
  worldGroup.add(new THREE.Points(emberGeo, emberMat));

  const bursts = [];
  function spawnBurst(position, color) {
    const count = 22;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions.set([position.x, position.y, position.z], i * 3);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.4 + Math.random() * 0.5;
      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const points = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.035, transparent: true, depthWrite: false }));
    points.userData.velocities = velocities;
    points.userData.life = 0;
    worldGroup.add(points);
    bursts.push(points);
  }

  // What the objects can do to the room as a whole.
  const fx = {
    setMood(color, dim) {
      mood.target.set(color);
      mood.targetDim = dim;
    },
    burst: spawnBurst,
    say: (text) => aiden.say(text),
  };

  const updaters = [];
  items.forEach((item, i) => {
    const make = EXPERIENCE_OBJECTS[item.id];
    const angle = THREE.MathUtils.degToRad(angles[i]);
    const group = new THREE.Group();
    group.position.set(Math.sin(angle) * EXPERIENCE_RADIUS, 0, -Math.cos(angle) * EXPERIENCE_RADIUS);
    group.lookAt(0, 0, 0);
    worldGroup.add(group);
    const obj = make(group, fx, item);

    const label = makeLabel(item.name);
    label.position.y = obj.labelY;
    group.add(label);
    group.userData.hoverTarget = label; // the tag pops on hover, not the whole object

    const hit = new THREE.Mesh(new THREE.SphereGeometry(obj.hitRadius, 12, 8), hitPadMaterial);
    hit.position.y = obj.centerY;
    hit.userData.owner = group;
    group.add(hit);
    group.userData.hitPad = hit;

    let step = 0;
    group.userData.onSelect = () => {
      const override = obj.onTap(step);
      const lines = item.lines || [];
      fx.say(override || lines[step % lines.length] || item.name);
      if (!override) step++;
    };
    if (obj.update) updaters.push(obj.update);
    interactive.push(group);
  });

  const previous = worldGroup.userData.onFrame;
  worldGroup.userData.onFrame = (delta, t) => {
    previous?.(delta, t);
    const k = Math.min(1, delta * 2);
    mood.color.lerp(mood.target, k);
    mood.dim += (mood.targetDim - mood.dim) * k;
    roomLight.color.copy(mood.color);
    roomLight.intensity = 1.2 * (1 - 0.8 * mood.dim);
    ambientLight.intensity = AMBIENT_INTENSITY * (1 - 0.7 * mood.dim);
    emberMat.color.copy(mood.color);
    emberMat.opacity = 0.35 * (1 - 0.5 * mood.dim);

    const pos = emberGeo.attributes.position;
    for (let i = 0; i < emberCount; i++) {
      let y = pos.getY(i) + emberSpeeds[i] * delta;
      if (y > 2.6) y = 0.2;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;

    for (let i = bursts.length - 1; i >= 0; i--) {
      const fxPoints = bursts[i];
      fxPoints.userData.life += delta;
      const p = fxPoints.geometry.attributes.position;
      const v = fxPoints.userData.velocities;
      for (let j = 0; j < p.count; j++) {
        p.setXYZ(j, p.getX(j) + v[j * 3] * delta, p.getY(j) + v[j * 3 + 1] * delta, p.getZ(j) + v[j * 3 + 2] * delta);
      }
      p.needsUpdate = true;
      fxPoints.material.opacity = Math.max(0, 1 - fxPoints.userData.life / 0.7);
      if (fxPoints.userData.life > 0.7) {
        worldGroup.remove(fxPoints);
        fxPoints.geometry.dispose();
        fxPoints.material.dispose();
        bursts.splice(i, 1);
      }
    }

    updaters.forEach((update) => update(delta, t));
  };
}

// Canvas text doesn't repaint itself when a webfont finishes loading, so the
// very first panels would render in the fallback serif/sans-serif until the
// next redraw (e.g. selecting something). Wait for the fonts once up front
// instead, so the opening scene is never a font-swap away from correct.
const fontsReady = document.fonts
  ? Promise.all([
      document.fonts.load(`400 64px ${FONT_DISPLAY}`),
      document.fonts.load(`600 64px ${FONT_DISPLAY}`),
      document.fonts.load(`600 22px ${FONT_BODY}`),
    ]).catch(() => {})
  : Promise.resolve();

// Testing shortcuts that skip the intro: index.html?space=lobby (or floor,
// reception, lounge, pooldeck) opens that space; ?room=5001 opens that room.
// Add &look=-76 (degrees, + = right) and &up=20 to start facing elsewhere.
const testParams = new URLSearchParams(location.search);
const testLook = { yaw: Number(testParams.get("look")) || 0, pitch: Number(testParams.get("up")) || 0 };
const startSpace = spaceList(HOTEL).find((s) => s.id === testParams.get("space"));
const startRoom = HOTEL.images.find((r) => r.number === testParams.get("room"));

fontsReady.then(() => {
  // AR may have started (and already queued the welcome) while fonts loaded.
  if (transition) return;
  if (startRoom) navigate(() => buildRoomDetail(HOTEL, startRoom));
  else navigate(startSpace ? startSpace.go : () => buildIntro(HOTEL));
});
/* =============================================================
   RENDER LOOP
   ============================================================= */

const clock = new THREE.Clock();
const _eyePosition = new THREE.Vector3();

renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();

  // Idle kiosk reset — nobody's touched a button, dragged the view, or
  // pulled a controller trigger for a while, so hand the next guest a
  // fresh How-to-explore intro instead of leaving them mid-stranger's-stay.
  if (!isAtHome && clock.elapsedTime - lastActivityTime > IDLE_TIMEOUT_SECONDS) {
    markActivity(); // reset now so the fade-back can't retrigger this every frame
    navigate(() => buildIntro(HOTEL));
  }

  worldGroup.children.forEach((child) => {
    if (child.userData.baseY !== undefined) {
      child.position.y =
        child.userData.baseY + Math.sin(clock.elapsedTime * 0.8 + child.userData.phase) * 0.02;
    }
  });

  worldGroup.userData.onFrame?.(delta, clock.elapsedTime);
  starGroup.rotation.y += delta * 0.004;
  updateTransition(delta);

  if (!renderer.xr.isPresenting) {
    if (!(motionOn && applyMotionLook(delta))) camera.rotation.set(pitch, yaw, 0, "YXZ");
  } else if (recenterFramesLeft > 0 && --recenterFramesLeft === 0) {
    userRig.position.y += EYE_HEIGHT - camera.getWorldPosition(_eyePosition).y;
    aiden.snap();
  }
  aiden.update(delta, clock.elapsedTime);

  // ---- Raycast: tracked hands/controllers > gaze (no hand in view) > desktop mouse ----
  let pickedRay = null;
  let mode = "desktop";
  updatePointer(controller0, delta);
  updatePointer(controller1, delta);
  const trackedControllers = renderer.xr.isPresenting
    ? [controller0, controller1].filter((c) => c.userData.connected && c.visible)
    : [];

  if (trackedControllers.length) {
    mode = "controller";
    trackedControllers.forEach((controller) => {
      const hit = pickFromController(controller);
      if (hit && !pickedRay) pickedRay = hit;
      if (hit) {
        controller.userData.lastHover = hit.object; // for a pinch that slips off
        controller.userData.lastHoverTime = clock.elapsedTime;
      }
      // Ray geometry is 5 m long — scale it to stop at whatever it hits.
      const ray = controller.userData.pointer.getObjectByName("ray");
      if (ray) ray.scale.z = (hit ? hit.distance : 2) / 5;
    });
  } else if (renderer.xr.isPresenting || motionOn) {
    // No hand currently tracked (or a phone held up like a window) —
    // pick from the center of the view, since that's what "looking at"
    // means here.
    mode = "gaze";
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    pickedRay = pick();
  } else {
    // Desktop preview — pick from the actual mouse position, so
    // clicking works wherever a button visually is on screen.
    raycaster.setFromCamera(mouseNDC, camera);
    pickedRay = pick();
  }

  const newHover = pickedRay ? pickedRay.object : null;

  if (newHover !== hovered) {
    hovered = newHover;
    dwellStart = clock.elapsedTime;
    if (hovered) sfx.hover();
  }

  if (hovered) {
    const eye = camera.getWorldPosition(_eyePosition);
    // Grow the cursor with distance so it stays visible on far panels.
    const cursorScale = Math.max(1, pickedRay.point.distanceTo(eye) * 0.9);
    reticle.visible = true;
    reticle.position.copy(pickedRay.point);
    reticle.lookAt(eye);
    reticle.scale.setScalar(cursorScale);

    // Dwell-to-select only applies when no hand is tracked — hands
    // use a pinch (selectstart listener), desktop uses a real click
    // (listener above), neither should need a forced wait.
    if (mode === "gaze") {
      const elapsed = (clock.elapsedTime - dwellStart) * 1000;
      const progress = Math.min(1, elapsed / DWELL_MS);
      dwellRing.visible = true;
      dwellRing.position.copy(pickedRay.point);
      dwellRing.lookAt(eye);
      dwellRing.scale.setScalar((0.3 + progress * 0.7) * cursorScale);
      dwellRing.material.opacity = 0.95;
      if (progress >= 1) {
        fireSelect(hovered);
        dwellStart = clock.elapsedTime; // avoid instant re-trigger
      }
    } else {
      dwellRing.visible = false;
    }
  } else {
    reticle.visible = false;
    dwellRing.visible = false;
  }

  // ---- Gentle hover lift so the focused panel reads as "live" ----
  // (3D objects lift just their name tag, so the object itself stays put.)
  interactiveObjects.forEach((obj) => {
    const target = obj === hovered ? (obj.userData.hoverTarget ? 1.2 : 1.06) : 1;
    const lifted = obj.userData.hoverTarget || obj;
    const k = Math.min(1, delta * 12);
    lifted.scale.x += (target - lifted.scale.x) * k;
    lifted.scale.y += (target - lifted.scale.y) * k;
  });

  renderer.render(scene, camera);
});

/* =============================================================
   DESKTOP HINT
   Fades out the first time someone drags/clicks, and whenever an
   immersive session starts (it lives in the DOM, not the scene,
   so it would otherwise linger behind the headset view).
   ============================================================= */

function hideDesktopHint() {
  document.getElementById("desktopHint")?.classList.add("hidden");
}

renderer.xr.addEventListener("sessionstart", hideDesktopHint);
