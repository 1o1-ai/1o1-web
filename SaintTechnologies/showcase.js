const featured = [["Hair","Shape, colour & movement","Meet your","next cut.","Cut & finish · Colour refresh · Blow-dry","hair.html"],["Skin","Facials & skin care","Give skin","a moment.","Hydration facial · Clean-up · Brow shaping","skin.html"],["Barber","Cuts & beard grooming","Get the","details right.","Beard sculpt · Hot-towel shave · Classic cut","barber.html"]];
const choices = Array.from(document.querySelectorAll(".showcase-tabs a"));
const visuals = Array.from(document.querySelectorAll(".showcase-art img"));
const label = document.querySelector("#showcase-label");
const title = document.querySelector("#showcase-title");
const detail = document.querySelector("#showcase-detail");
const action = document.querySelector("#showcase-link");
function show(index) {
  const [name, subtitle, heading, emphasis, treatments, path] = featured[index];
  label.textContent = subtitle;
  const italic = document.createElement("em");
  italic.textContent = emphasis;
  title.replaceChildren(heading, document.createElement("br"), italic);
  detail.textContent = treatments;
  action.href = path;
  action.firstChild.textContent = "Explore " + name.toLowerCase() + " ";
  choices.forEach((choice, position) => {
    if (position === index) choice.setAttribute("aria-current", "true");
    else choice.removeAttribute("aria-current");
  });
  visuals.forEach((visual, position) => {
    visual.classList.toggle("active", position === index);
    if (position === index) visual.removeAttribute("aria-hidden");
    else visual.setAttribute("aria-hidden", "true");
  });
}
choices.forEach((choice, index) => choice.addEventListener("click", event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  show(index);
}));