const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const scenes = [...document.querySelectorAll("[data-motion]")];
const hero = document.querySelector(".hero");
let queued = false;
function updateMotion() {
  queued = false;
  if (motionPreference.matches) return;
  const height = window.innerHeight;
  for (const scene of scenes) {
    const bounds = scene.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > height) continue;
    const progress = Math.max(
      0,
      Math.min(1, (height - bounds.top) / (height + bounds.height)),
    );
    const entering = Math.min(1, Math.max(0, (height - bounds.top) / (height * 0.5)));
    const leaving = Math.min(1, Math.max(0, bounds.bottom / (height * 0.45)));
    scene.style.setProperty("--win", Math.min(entering, leaving).toFixed(3));
    scene.style.setProperty("--scene-shift", `${(progress - 0.5) * 30}px`);
  }
}
function scheduleMotion() {
  if (!queued && !motionPreference.matches) {
    queued = true;
    requestAnimationFrame(updateMotion);
  }
}
window.addEventListener("scroll", scheduleMotion, { passive: true });
window.addEventListener("resize", scheduleMotion);
motionPreference.addEventListener("change", () => {
  for (const scene of scenes) {
    scene.style.removeProperty("--win");
    scene.style.removeProperty("--scene-shift");
  }

  scheduleMotion();
});
scheduleMotion();

// Rotate personal notes only while the introduction is on screen.
const notes = [
  ["Analizo cada proceso", "y busco cómo mejorarlo."],
  ["Busco comprender a fondo", "cómo funciona cada sistema."],
  ["Si una tarea se repite,", "diseño cómo automatizarla."],
  ["Aprendo diagnosticando", "y corrigiendo lo que falla."],
];
const note = document.querySelector(".hero-note");
const phrase = document.querySelector("#note-phrase");
const nextNote = document.querySelector(".note-icon");
let noteIndex = 0;
let noteTimer;
let noteVisible = true;
// Las frases se detienen mientras el puntero o el foco están sobre ellas.
let noteHeld = false;
function showNextNote() {
  noteIndex = (noteIndex + 1) % notes.length;
  phrase.replaceChildren(
    document.createTextNode(notes[noteIndex][0]),
    document.createElement("br"),
    document.createTextNode(notes[noteIndex][1]),
  );
  phrase.classList.remove("phrase-enter");
  if (!motionPreference.matches) {
    void phrase.offsetWidth;
    phrase.classList.add("phrase-enter");
  }
}
function syncNotes() {
  clearInterval(noteTimer);
  const playing =
    !motionPreference.matches && !noteHeld && noteVisible && !document.hidden;
  note.classList.toggle("is-playing", playing);
  if (playing) noteTimer = setInterval(showNextNote, 5500);
}
if (note && phrase && nextNote) {
  nextNote.disabled = false;
  nextNote.addEventListener("click", () => {
    showNextNote();
    syncNotes();
  });
  const hold = (value) => () => {
    noteHeld = value;
    syncNotes();
  };
  note.addEventListener("pointerenter", hold(true));
  note.addEventListener("pointerleave", hold(false));
  note.addEventListener("focusin", hold(true));
  note.addEventListener("focusout", hold(false));
  document.addEventListener("visibilitychange", syncNotes);
  motionPreference.addEventListener("change", syncNotes);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      noteVisible = entry.isIntersecting;
      syncNotes();
    }).observe(note);
  }
  syncNotes();
}

const projectHeading = document.querySelector(".section-heading");
if (projectHeading && "IntersectionObserver" in window) {
  const entrance = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      if (!motionPreference.matches)
        projectHeading.classList.add("has-entered");
      entrance.disconnect();
    },
    { threshold: 0.25 },
  );
  entrance.observe(projectHeading);
}

// ---------- Portfolio vivo: mejoras progresivas ----------
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const header = document.querySelector(".site-header");
const progressBar = document.querySelector(".progress");
const studio = document.querySelector(".studio");
const flood = document.querySelector(".flood");
const desktop = window.matchMedia("(min-width: 1000px)");
const spyLinks = [...document.querySelectorAll("nav a[href^='#']")];
const spyTargets = spyLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);
const darkZones = [...document.querySelectorAll(".projects")];
// Tarjetas claras dentro de la sección oscura.
const lightZones = [...document.querySelectorAll(".studio")];
let liveQueued = false;

function updateLive() {
  liveQueued = false;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const y = window.scrollY;
  progressBar?.style.setProperty("--progress", max > 0 ? y / max : 0);

  const line = window.innerHeight * 0.4;
  let current = null;
  for (const target of spyTargets) {
    if (target.getBoundingClientRect().top <= line) current = target.id;
  }
  for (const link of spyLinks) {
    if (link.getAttribute("href") === `#${current}`)
      link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }

  // La cabecera es fija: transparente al bajar y con texto claro sobre las zonas oscuras.
  if (header) {
    header.classList.toggle("is-scrolled", y > 24);
    const mid = header.offsetHeight / 2;
    const under = (zone) => {
      const box = zone.getBoundingClientRect();
      return box.top <= mid && box.bottom >= mid;
    };
    header.classList.toggle("is-dark", darkZones.some(under) && !lightZones.some(under));
  }
  if (motionPreference.matches) return;
  if (studio && flood) {
    const t = desktop.matches
      ? clamp(1 - flood.getBoundingClientRect().top / window.innerHeight, 0, 1)
      : 0;
    studio.style.setProperty("--depth", 1 - t * 0.04);
    studio.style.setProperty("--dim", 1 - t * 0.22);
  }
  // El título de proyectos queda fijo y se desvanece al taparlo la primera tarjeta.
  if (projectHeading && studio) {
    if (desktop.matches) {
      const fade = clamp(
        (studio.getBoundingClientRect().top - 100) / projectHeading.offsetHeight,
        0,
        1,
      );
      projectHeading.style.opacity = fade.toFixed(3);
    } else projectHeading.style.removeProperty("opacity");
  }
}
function scheduleLive() {
  if (!liveQueued) {
    liveQueued = true;
    requestAnimationFrame(updateLive);
  }
}
window.addEventListener("scroll", scheduleLive, { passive: true });
window.addEventListener("resize", scheduleLive);
scheduleLive();

// Entrada al hacer scroll y contadores (el contenido final está en el HTML).
function runCounter(element) {
  const target = Number(element.dataset.count);
  const suffix = element.dataset.suffix || "";
  const start = performance.now();
  const duration = 1400;
  (function frame(now) {
    const p = clamp((now - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - p, 4);
    element.textContent = `${Math.round(target * eased)}${suffix}`;
    if (p < 1) requestAnimationFrame(frame);
  })(start);
}
if ("IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        if (entry.target.dataset.count && !motionPreference.matches)
          runCounter(entry.target);
        reveal.unobserve(entry.target);
      }
    },
    { threshold: 0.2, rootMargin: "0px 0px -6% 0px" },
  );
  for (const element of document.querySelectorAll(
    "[data-reveal], [data-watch], [data-count]",
  )) {
    if (element.dataset.count && !motionPreference.matches)
      element.textContent = `0${element.dataset.suffix || ""}`;
    reveal.observe(element);
  }
} else {
  for (const element of document.querySelectorAll("[data-reveal]"))
    element.classList.add("in");
}

// El nombre entra letra a letra; el texto accesible se conserva en el h1.
const title = document.querySelector("h1");
if (title && !motionPreference.matches) {
  title.setAttribute(
    "aria-label",
    title.textContent.replace(/\s+/g, " ").trim(),
  );
  let index = 0;
  const wrap = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        if (child.tagName !== "BR") wrap(child);
      } else if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            fragment.append(" ");
            continue;
          }
          const word = document.createElement("span");
          word.className = "word";
          word.setAttribute("aria-hidden", "true");
          for (const letter of part) {
            const char = document.createElement("span");
            char.className = "char";
            char.textContent = letter;
            char.style.setProperty("--i", index++);
            word.append(char);
          }
          fragment.append(word);
        }
        child.replaceWith(fragment);
      }
    }
  };
  wrap(title);
}

// Interacciones con puntero: solo con ratón y sin movimiento reducido.
function enablePointerEffects() {
  if (!finePointer.matches || motionPreference.matches) return;
  const stageHero = document.querySelector(".hero");
  if (stageHero) {
    const glow = document.createElement("div");
    glow.className = "hero-glow";
    glow.setAttribute("aria-hidden", "true");
    stageHero.prepend(glow);
    stageHero.addEventListener("pointermove", (event) => {
      const box = stageHero.getBoundingClientRect();
      stageHero.style.setProperty("--mx", `${event.clientX - box.left}px`);
      stageHero.style.setProperty("--my", `${event.clientY - box.top}px`);
      stageHero.classList.add("has-pointer");
    });
    stageHero.addEventListener("pointerleave", () =>
      stageHero.classList.remove("has-pointer"),
    );
  }

  for (const element of document.querySelectorAll(".button, .header-cv")) {
    element.addEventListener("pointermove", (event) => {
      const box = element.getBoundingClientRect();
      const dx = event.clientX - (box.left + box.width / 2);
      const dy = event.clientY - (box.top + box.height / 2);
      element.style.setProperty("--mag-x", `${clamp(dx * 0.22, -10, 10)}px`);
      element.style.setProperty("--mag-y", `${clamp(dy * 0.3, -8, 8)}px`);
    });
    element.addEventListener("pointerleave", () => {
      element.style.removeProperty("--mag-x");
      element.style.removeProperty("--mag-y");
    });
  }
}
enablePointerEffects();

// Al abrir un desplegable, asegurar que su contenido queda a la vista.
for (const detail of document.querySelectorAll(".project-details")) {
  detail.addEventListener("toggle", () => {
    if (!detail.open) return;
    requestAnimationFrame(() => {
      const box = detail.getBoundingClientRect();
      const delta = Math.min(box.bottom - window.innerHeight + 28, box.top - 96);
      if (delta > 8)
        window.scrollBy({
          top: delta,
          behavior: motionPreference.matches ? "auto" : "smooth",
        });
    });
  });
}

// Las especialidades se escriben y se borran una a una, como un cursor.
const typed = document.querySelector(".typed");
if (typed) {
  const words = typed.dataset.words.split("|");
  const full = typed.textContent.trim();
  typed.setAttribute("aria-label", full);
  const text = document.createElement("span");
  const caret = document.createElement("span");
  text.className = "typed-text";
  caret.className = "typed-caret";
  text.setAttribute("aria-hidden", "true");
  caret.setAttribute("aria-hidden", "true");
  typed.replaceChildren(text, caret);
  let word = 0;
  let length = 0;
  let deleting = false;
  let typedTimer;
  let typedVisible = true;
  const draw = () => {
    text.textContent = words[word].slice(0, length);
  };
  function typeStep() {
    const current = words[word];
    if (!deleting) {
      length++;
      draw();
      if (length === current.length) {
        deleting = true;
        typedTimer = setTimeout(typeStep, 1500);
      } else typedTimer = setTimeout(typeStep, 90);
    } else {
      length--;
      draw();
      if (length === 0) {
        deleting = false;
        word = (word + 1) % words.length;
        typedTimer = setTimeout(typeStep, 350);
      } else typedTimer = setTimeout(typeStep, 40);
    }
  }
  function syncTyped() {
    clearTimeout(typedTimer);
    if (motionPreference.matches) {
      text.textContent = full;
      caret.hidden = true;
      typed.classList.add("is-ready");
      return;
    }
    if (caret.hidden) {
      caret.hidden = false;
      word = 0;
      length = 0;
      deleting = false;
    }
    draw();
    typed.classList.add("is-ready");
    if (typedVisible && !document.hidden) typedTimer = setTimeout(typeStep, 200);
  }
  document.addEventListener("visibilitychange", syncTyped);
  motionPreference.addEventListener("change", syncTyped);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      typedVisible = entry.isIntersecting;
      syncTyped();
    }).observe(typed);
  }
  syncTyped();
}

// Flood: el coche recorre la carretera mientras sube el agua. Si el agua lo
// alcanza se detiene y todo se reinicia; si llega al final antes, vuelve a salir.
const floodCard = document.querySelector(".flood");
const floodWater = floodCard?.querySelector(".flood-water");
const floodRoad = floodCard?.querySelector(".road");
const floodCar = floodCard?.querySelector(".car");
if (floodCard && floodWater && floodRoad && floodCar) {
  const between = (min, max) => min + Math.random() * (max - min);
  const START_X = -140;
  const CAR_WIDTH = 72;
  const APPROACH = 90; // px antes de la carretera en los que el agua puede esperar al coche
  const SURFACE = 56; // distancia entre la base del agua y la ola intermedia
  let phase = "run";
  let level = 0;
  let carX = START_X;
  let carSpeed = between(150, 260);
  let waterSpeed = 30;
  let phaseTime = 0;
  let drainFrom = 0;
  let cardHeight = 0;
  let hitLevel = 0;
  let roadWidth = 0;
  let frame = 0;
  let lastTime = 0;
  let floodVisible = false;

  function measure() {
    const card = floodCard.getBoundingClientRect();
    const road = floodRoad.getBoundingClientRect();
    cardHeight = card.height;
    roadWidth = road.width;
    hitLevel = card.height - (road.bottom - card.top) + SURFACE;
  }
  function newRound() {
    phase = "run";
    level = 0;
    carX = START_X;
    carSpeed = between(150, 260);
    waterSpeed = hitLevel / between(12, 25);
    floodCard.classList.remove("is-flooded");
  }
  function render() {
    floodWater.style.transform = `translateY(${cardHeight + 70 - level}px)`;
    floodCar.style.transform = `translateX(${carX}px)`;
  }
  function step(now) {
    frame = 0;
    const dt = Math.min((now - lastTime) / 1000, 0.1);
    lastTime = now;
    if (phase === "run") {
      carX += carSpeed * dt;
      if (carX > roadWidth + 24) {
        carX = START_X;
        carSpeed = between(150, 260);
      }
      // El agua solo alcanza al coche cuando está entero a la vista: si está dando
      // la vuelta fuera de pantalla, se frena junto a la carretera y lo espera.
      const onScreen = carX >= 0 && carX + CAR_WIDTH <= roadWidth;
      const remaining = hitLevel - level;
      let rise = waterSpeed;
      if (!onScreen && remaining < APPROACH) rise *= Math.max(remaining, 0) / APPROACH;
      level = Math.min(level + rise * dt, hitLevel);
      if (level >= hitLevel && onScreen) {
        phase = "flooded";
        phaseTime = 0;
        floodCard.classList.add("is-flooded");
      }
    } else if (phase === "flooded") {
      phaseTime += dt;
      if (phaseTime > 1.6) {
        phase = "draining";
        phaseTime = 0;
        drainFrom = level;
        carX = START_X;
        floodCard.classList.remove("is-flooded");
      }
    } else {
      phaseTime += dt;
      const p = Math.min(phaseTime / 2.2, 1);
      level = drainFrom * (1 - (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2));
      if (p === 1) newRound();
    }
    render();
    schedule();
  }
  function schedule() {
    const playing = floodVisible && !document.hidden && !motionPreference.matches;
    if (playing && !frame) frame = requestAnimationFrame(step);
  }
  function syncFlood() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (motionPreference.matches) {
      floodWater.style.removeProperty("transform");
      floodCar.style.removeProperty("transform");
      return;
    }
    lastTime = performance.now();
    schedule();
  }
  measure();
  newRound();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(floodCard);
  window.addEventListener("resize", measure);
  document.addEventListener("visibilitychange", syncFlood);
  motionPreference.addEventListener("change", syncFlood);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        floodVisible = entry.isIntersecting;
        syncFlood();
      },
      { threshold: 0.1 },
    ).observe(floodCard);
  }
}
