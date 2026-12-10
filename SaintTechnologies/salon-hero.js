const scene = document.querySelector(".salon-scene");
const toggle = scene.querySelector(".scene-toggle");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let paused = false;

function resetTilt() {
  scene.style.removeProperty("--tilt-x");
  scene.style.removeProperty("--tilt-y");
}

function updateMotion() {
  scene.classList.toggle("motion-enabled", !reducedMotion.matches);
  scene.classList.toggle("motion-paused", paused);
  toggle.hidden = reducedMotion.matches;
  toggle.textContent = paused ? "Resume motion" : "Pause motion";
  if (paused || reducedMotion.matches) resetTilt();
}

toggle.addEventListener("click", () => {
  paused = !paused;
  updateMotion();
});
scene.addEventListener("pointermove", event => {
  if (paused || reducedMotion.matches || event.pointerType !== "mouse") return;
  const bounds = scene.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - 0.5;
  const y = (event.clientY - bounds.top) / bounds.height - 0.5;
  scene.style.setProperty("--tilt-x", (-y * 3) + "deg");
  scene.style.setProperty("--tilt-y", (x * 4) + "deg");
});
scene.addEventListener("pointerleave", resetTilt);
reducedMotion.addEventListener("change", updateMotion);
updateMotion();