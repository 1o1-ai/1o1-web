const scene = document.querySelector(".salon-scene");
const toggle = scene.querySelector(".scene-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let motionOverride = null;

function resetTilt() {
  scene.style.removeProperty("--tilt-x");
  scene.style.removeProperty("--tilt-y");
}

function updateMotion() {
  const playing = motionOverride ?? !reducedMotion.matches;
  scene.classList.toggle("motion-enabled", playing);
  scene.classList.toggle("motion-paused", !playing);
  toggle.hidden = false;
  toggle.textContent = playing ? "Pause motion" : "Play motion";
  if (!playing || reducedMotion.matches) resetTilt();
}

toggle.addEventListener("click", () => {
  motionOverride = !(motionOverride ?? !reducedMotion.matches);
  updateMotion();
});
scene.addEventListener("pointermove", event => {
  if (scene.classList.contains("motion-paused") || reducedMotion.matches || event.pointerType !== "mouse") return;
  const bounds = scene.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  scene.style.setProperty("--tilt-x", (-y * 3) + "deg");
  scene.style.setProperty("--tilt-y", (x * 4) + "deg");
});
scene.addEventListener("pointerleave", resetTilt);
reducedMotion.addEventListener("change", () => {
  motionOverride = null;
  updateMotion();
});
updateMotion();