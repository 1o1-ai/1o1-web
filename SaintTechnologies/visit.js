const planner = document.querySelector("#planner");
const estimate = document.querySelector("#estimate");
const save = document.querySelector("#save");
const requested = new URLSearchParams(location.search).get("service");
const services = Array.from(planner.querySelectorAll("input"));
const rupees = new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0});
for (const service of services) service.checked = service.value === requested;
function selectedServices() {
  return services.filter(service => service.checked);
}
function showEstimate() {
  const selected = selectedServices();
  const minutes = selected.reduce((total, service) => total + Number(service.dataset.time), 0);
  const price = selected.reduce((total, service) => total + Number(service.dataset.price), 0);
  estimate.textContent = selected.length ? minutes + " min · " + rupees.format(price) + " estimated" : "Choose a service to see your estimate.";
  save.disabled = selected.length === 0;
}
planner.addEventListener("change", showEstimate);
save.addEventListener("click", () => {
  const selected = selectedServices().map(service => service.value);
  const summary = ["Saint Salon service shortlist", ...selected, estimate.textContent, "Confirm availability and pricing with the salon."].join("\n");
  const url = URL.createObjectURL(new Blob([summary], {type:"text/plain"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "saint-salon-shortlist.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
showEstimate();