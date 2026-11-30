import {
  changeQuantity, createDemoStore, getCart, managementModules, maxQuantity, money, orderItemsText,
  orderMessage, payments, products, regions, reviewOrder, statuses,
} from "./demo.mjs";

const icons = {
  brand: '<path d="M7 6V4h5v2M6 7h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm12 6c1-2 2-3 3-4 2 3 2 4 2 6a3 3 0 0 1-6 0"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9c5 5 5 13 0 18-5-5-5-13 0-18Z"/>',
  map: '<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bag: '<path d="M5 8h14l2 12H3L5 8Zm3 1V7a4 4 0 0 1 8 0v2"/>',
  box: '<path d="m12 3 8 4v10l-8 4-8-4V7l8-4Zm-8 4 8 4 8-4m-8 4v10"/>',
  message: '<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10m-10 4h7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};

const byId = (id) => document.getElementById(id);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

for (const target of document.querySelectorAll("[data-icon]")) {
  const shape = icons[target.dataset.icon];
  if (shape) target.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${shape}</svg>`;
}

const store = createDemoStore();
const form = byId("checkout-form");
const controls = new Map();
let cart = {};
let review = null;
let recentOrderId = null;

function appendOptions(select, options) {
  for (const option of options) select.add(new Option(option, option));
}
appendOptions(form.elements.region, regions);
appendOptions(byId("status-filter"), statuses);

function photo(product) {
  const node = element("span", undefined, `product-photo photo-${product.id}`);
  node.setAttribute("aria-hidden", "true");
  return node;
}

function quantityButton(product, delta) {
  const action = delta > 0 ? "Adicionar" : "Remover";
  const button = element("button", delta > 0 ? "+" : "−");
  button.type = "button";
  button.setAttribute("aria-label", `${action} ${product.name}`);
  button.addEventListener("click", () => {
    updateCart(product.id, delta);
    if (button.disabled) {
      const alternative = controls.get(product.id)[delta > 0 ? "minus" : "plus"];
      alternative.focus({ preventScroll: true });
    }
  });
  return button;
}

for (const product of products) {
  const label = `${product.name} (${product.size})`;
  const appCard = element("article", undefined, "app-product");
  const info = element("div");
  info.append(element("h4", label), element("p", money(product.cents), "price"));
  const quantity = element("div", undefined, "quantity");
  const minus = quantityButton(product, -1);
  const plus = quantityButton(product, 1);
  const output = element("output", "0");
  output.setAttribute("aria-label", `Quantidade de ${product.name}`);
  quantity.append(minus, output, plus);
  appCard.append(photo(product), info, quantity);
  byId("app-products").append(appCard);
  controls.set(product.id, { minus, plus, output });

  const storeCard = element("article", undefined, "store-product");
  const addFromSite = element("a", "Adicionar no app", "button");
  addFromSite.href = "#app";
  addFromSite.setAttribute("aria-label", `Adicionar ${product.name} no app`);
  addFromSite.addEventListener("click", () => {
    updateCart(product.id, 1);
    showStep("catalogo-app");
    byId("go-checkout").focus({ preventScroll: true });
  });
  storeCard.append(photo(product), element("h4", label), element("p", money(product.cents), "price"), addFromSite);
  byId("produtos-site").append(storeCard);

  const adminProduct = element("li");
  adminProduct.append(element("strong", label), element("span", money(product.cents), "price"));
  byId("admin-products").append(adminProduct);
}

function renderCart() {
  for (const [id, { minus, plus, output }] of controls) {
    const quantity = cart[id] ?? 0;
    output.value = String(quantity);
    minus.disabled = quantity === 0;
    plus.disabled = quantity === maxQuantity;
  }
  const { items, total } = getCart(cart);
  byId("cart-total").textContent = money(total);
  byId("go-checkout").disabled = items.length === 0;
}

function updateCart(id, delta) {
  cart = changeQuantity(cart, id, delta);
  review = null;
  renderCart();
}

const steps = ["catalogo-app", "checkout-step", "review-step", "success-step"];
function showStep(id, heading) {
  for (const step of steps) byId(step).hidden = step !== id;
  if (heading) byId(heading).focus({ preventScroll: true });
}

byId("go-checkout").addEventListener("click", () => showStep("checkout-step", "checkout-title"));
for (const button of document.querySelectorAll("[data-back-to-catalog]")) {
  button.addEventListener("click", () => {
    showStep("catalogo-app");
    controls.get(products[0].id).plus.focus({ preventScroll: true });
  });
}

byId("fill-example").addEventListener("click", () => {
  form.elements.name.value = "Cliente Demo";
  form.elements.address.value = "Rua Exemplo, 120";
  form.elements.region.value = regions[0];
  form.elements.payment.value = payments[0];
  byId("checkout-error").hidden = true;
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const error = byId("checkout-error");
  error.hidden = true;
  try {
    review = reviewOrder(cart, Object.fromEntries(new FormData(form)));
  } catch (reason) {
    error.textContent = reason.message;
    error.hidden = false;
    return;
  }
  byId("order-message").textContent = orderMessage(review);
  showStep("review-step", "review-title");
});

byId("edit-order").addEventListener("click", () => showStep("checkout-step", "checkout-title"));
byId("submit-order").addEventListener("click", () => {
  if (!review) return;
  const created = store.submit(review);
  recentOrderId = created.id;
  review = null;
  cart = {};
  form.reset();
  renderCart();
  selectAdminView("orders");
  byId("status-filter").value = "";
  renderOrders();
  byId("success-copy").textContent = `O pedido #${created.id} está disponível no painel. A mensagem foi simulada nesta página.`;
  showStep("success-step", "success-title");
});

function renderMetrics() {
  const allOrders = store.list();
  const metrics = [
    ["Pedidos", allOrders.length],
    ...statuses.slice(0, 3).map((status) => [status, allOrders.filter((order) => order.status === status).length]),
  ];
  byId("admin-metrics").replaceChildren(...metrics.map(([name, count]) => {
    const cell = element("div", undefined, "metric");
    cell.append(element("strong", String(count)), element("span", name));
    return cell;
  }));
}

function orderRow(order) {
  const row = element("tr");
  const code = element("th", `#${order.id}`);
  code.scope = "row";
  const client = element("td", order.name);
  client.append(element("small", order.region));
  const details = element("details", undefined, "order-details");
  details.append(
    element("summary", "Ver entrega"),
    element("p", order.address),
    element("p", order.payment),
  );
  client.append(details);
  const items = element("td", orderItemsText(order.items), "order-items");
  const statusCell = element("td");
  const select = element("select", undefined, "status");
  select.id = `status-order-${order.id}`;
  select.setAttribute("aria-label", `Status do pedido #${order.id}`);
  appendOptions(select, statuses);
  select.value = order.status;
  select.dataset.status = order.status;
  select.addEventListener("change", () => {
    if (!store.changeStatus(order.id, select.value)) return;
    renderOrders();
    (byId(select.id) ?? byId("status-filter")).focus({ preventScroll: true });
  });
  statusCell.append(select);
  row.append(code, client, items, element("td", money(order.total), "order-total"), statusCell);
  return row;
}

function renderOrders() {
  renderMetrics();
  const orders = store.list(byId("status-filter").value);
  byId("orders-list").replaceChildren(...orders.map(orderRow));
  const highlight = byId("highlight-order");
  const recent = orders.find((order) => order.id === recentOrderId);
  highlight.hidden = !recent;
  highlight.textContent = recent ? `Pedido da demonstração #${recent.id} · ${recent.status}` : "";
  byId("orders-empty").hidden = orders.length !== 0;
}

const adminButtons = document.querySelectorAll("[data-admin-view]");
function selectAdminView(view) {
  byId("orders-view").hidden = view !== "orders";
  byId("admin-catalog-view").hidden = view !== "catalog";
  for (const button of adminButtons) button.setAttribute("aria-pressed", String(button.dataset.adminView === view));
}
for (const button of adminButtons) {
  button.addEventListener("click", () => selectAdminView(button.dataset.adminView));
}
byId("status-filter").addEventListener("change", renderOrders);

const moduleButtons = managementModules.map((module, index) => {
  const button = element("button", module.title);
  button.type = "button";
  button.setAttribute("aria-controls", "management-detail");
  button.addEventListener("click", () => showManagement(index));
  return button;
});
byId("management-options").append(...moduleButtons);

function showManagement(index) {
  const module = managementModules[index];
  for (const [position, button] of moduleButtons.entries()) button.setAttribute("aria-pressed", String(position === index));
  const list = element("ul");
  list.append(...module.examples.map((example) => element("li", example)));
  byId("management-detail").replaceChildren(element("h3", module.title), element("p", module.summary), list);
}

appendOptions(form.elements.payment, payments);
renderCart();
renderOrders();
showManagement(0);
