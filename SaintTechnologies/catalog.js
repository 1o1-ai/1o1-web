(() => {
  const root = document.querySelector("#catalog");
  const mode = root.dataset.mode;
  const productPage = mode === "products";
  const planner = mode === "visit";
  const branches = ["Khan Market", "Promenade"];
  const genderLabels = {Female: "Women", Male: "Men", Both: "Any"};
  const params = new URLSearchParams(location.search);
  const requestedBranch = branches.indexOf(params.get("branch"));
  let branch = Math.max(requestedBranch, 0);
  const chosen = new Set(salonCatalog.services.filter(item => item.id === params.get("service")).map(item => item.id));
  const records = (productPage ? salonCatalog.products : salonCatalog.services).filter(item => {
    if (mode === "hair") return item.category === "Hair";
    if (mode === "skin") return item.category === "Skin";
    if (mode === "barber") return item.category === "Hair" && item.client === "Male";
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));
  const money = new Intl.NumberFormat("en-IN", {style: "currency", currency: "INR", maximumFractionDigits: 2});
  const pageSize = 24;
  let page = 0;

  function element(tag, value = "", className = "") {
    const node = document.createElement(tag);
    node.textContent = value;
    node.className = className;
    return node;
  }

  const controls = element("div", "", "catalog-controls");
  function field(label, input) {
    const wrapper = element("label", label);
    wrapper.append(input);
    controls.append(wrapper);
    return input;
  }
  function select(label, choices, initial = "") {
    const input = element("select");
    for (const [value, caption] of choices) input.add(new Option(caption, value, false, value === initial));
    return field(label, input);
  }
  function options(key) {
    return [...new Set(records.map(item => item[key]).filter(value => value && value !== "Not Available"))]
      .sort((a, b) => a.localeCompare(b)).map(value => [value, value]);
  }

  const branchField = productPage ? null : select("Branch", branches.map((name, index) => [String(index), name]), String(branch));
  const client = productPage || mode === "barber" ? null : select("Client", [["", "All"], ["Female", "Women"], ["Male", "Men"]]);
  const stylist = productPage ? null : select("Stylist", [["", "Any"], ["Female", "Female stylist"], ["Male", "Male stylist"]]);
  const category = select("Category", [["", "All categories"], ...options(planner || productPage ? "category" : "subcategory")], params.get("category") || "");
  const brand = productPage ? select("Brand", [["", "All brands"], ...options("brand")]) : null;
  const search = field(productPage ? "Search products" : "Search services", element("input"));
  search.type = "search";
  search.value = params.get("q") || "";
  const count = element("p");
  count.setAttribute("role", "status");
  const list = element("div", "", "menu-rows");
  const pager = element("div", "", "catalog-pager");
  const previous = element("button", "Previous", "pill");
  const next = element("button", "Next", "pill");
  pager.append(previous, next);
  const summary = element("p", "", "catalog-summary");
  summary.setAttribute("aria-live", "polite");
  const save = element("button", "Save my shortlist", "pill");
  root.append(controls);
  const call = element("a", "", "pill booking-call");
  if (planner) root.append(summary, save, call);
  root.append(count, list, pager);

  function selections() {
    return records.filter(item => chosen.has(item.id));
  }

  function updateSummary() {
    const selected = selections();
    const minutes = selected.reduce((sum, item) => sum + item.minutes, 0);
    const price = selected.reduce((sum, item) => sum + item.prices[branch], 0);
    summary.textContent = selected.length
      ? selected.length + " selected · " + minutes + " min · " + money.format(price) + " estimated before GST"
      : "Choose services to estimate your visit.";
    save.disabled = selected.length === 0;
  }

  function card(item) {
    const article = element("article");
    const detail = element("div");
    const tags = [item.subcategory || item.category, item.brand === "Not Available" ? null : item.brand];
    if (!productPage) tags.push(genderLabels[item.client], "Stylist: " + (item.stylist === "Both" ? "Any" : item.stylist));
    detail.append(element("p", tags.filter(Boolean).join(" · "), "eyebrow"), element("h3", item.name));
    const meta = element("div", "", "service-meta");
    if (productPage) {
      meta.append(element("span", item.price ? "MRP " + money.format(item.price) : "Ask for MRP"));
    } else {
      meta.append(element("span", item.minutes + " min · " + money.format(item.prices[branch])));
      if (planner) {
        const label = element("label", "Select ");
        const checkbox = element("input");
        checkbox.type = "checkbox";
        checkbox.checked = chosen.has(item.id);
        checkbox.setAttribute("aria-label", "Select " + item.name);
        checkbox.addEventListener("change", () => {
          if (checkbox.checked) chosen.add(item.id);
          else chosen.delete(item.id);
          updateSummary();
        });
        label.append(checkbox);
        meta.append(label);
      } else {
        const link = element("a", "Select →");
        link.setAttribute("aria-label", "Select " + item.name);
        link.href = "visit.html?" + new URLSearchParams({service: item.id, branch: branches[branch]}) + "#catalog";
        meta.append(link);
      }
    }
    article.append(detail, meta);
    return article;
  }

  function render() {
    if (branchField) branch = Number(branchField.value);
    const query = search.value.trim().toLowerCase();
    const categoryKey = planner || productPage ? "category" : "subcategory";
    const matches = records.filter(item =>
      (!client?.value || item.client === client.value || item.client === "Both") &&
      (!stylist?.value || item.stylist === stylist.value || item.stylist === "Both") &&
      (!category.value || item[categoryKey] === category.value) &&
      (!brand?.value || item.brand === brand.value) &&
      [item.name, item.brand, item.group, item.subcategory, item.category].filter(Boolean).join(" ").toLowerCase().includes(query));
    const start = page * pageSize;
    count.textContent = matches.length ? "Showing " + (start + 1) + "–" + Math.min(start + pageSize, matches.length) + " of " + matches.length : "No matches.";
    list.replaceChildren(...matches.slice(start, start + pageSize).map(card));
    previous.disabled = page === 0;
    next.disabled = start + pageSize >= matches.length;
    if (planner) {
      updateSummary();
      const phone = branch === 0 ? "+919311429017" : "+919311475583";
      call.href = "tel:" + phone;
      call.textContent = "Call " + branches[branch] + " to book";
    }
  }

  controls.addEventListener("input", () => {
    page = 0;
    render();
  });
  function changePage(delta) {
    page += delta;
    render();
    count.scrollIntoView({block: "nearest"});
    count.tabIndex = -1;
    count.focus({preventScroll: true});
  }
  previous.addEventListener("click", () => changePage(-1));
  next.addEventListener("click", () => changePage(1));
  save.addEventListener("click", () => {
    const lines = ["Saint Salon service shortlist", branches[branch], ...selections().map(item => item.name),
      summary.textContent, "Confirm availability and pricing with the salon."];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], {type: "text/plain"}));
    const link = element("a");
    link.href = url;
    link.download = "saint-salon-shortlist.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render();
})();
