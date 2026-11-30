import {
  changeQuantity, createDemoStore, getCart, managementModules, maxQuantity, money, orderItemsText,
  orderMessage, payments, productFromSearch, products, regions, reviewOrder, statuses,
} from "./demo.mjs";

import { renderIcons } from "./icons.mjs";
import { mountDeliveryPreview } from "./delivery-ui.mjs";

const byId = (id) => document.getElementById(id);
function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

renderIcons();

const store = createDemoStore();
const form = byId("checkout-form");
const controls = new Map();
const linkedProduct = productFromSearch(window.location.search);
let cart = linkedProduct ? changeQuantity({}, linkedProduct, 1) : {};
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

const purchaseSteps = ["catalogo-app", "checkout-step", "review-step", "success-step"];
const purchaseHeadings = {
  "catalogo-app": "app-catalog-heading",
  "checkout-step": "checkout-title",
  "review-step": "review-title",
  "success-step": "success-title",
};
let currentPurchaseStep = purchaseSteps[0];

function showStep(id, heading) {
  const history = id === "app-history";
  const staff = id === "staff-app";
  if (!history && !staff) currentPurchaseStep = id;

  for (const step of purchaseSteps) byId(step).hidden = step !== id;
  byId("app-history").hidden = !history;
  byId("staff-app").hidden = !staff;
  byId("app-nav-shop").setAttribute("aria-pressed", String(!history && !staff));
  byId("app-nav-history").setAttribute("aria-pressed", String(history));
  byId("app-nav-staff").setAttribute("aria-pressed", String(staff));

  const progress = byId("checkout-progress");
  const index = purchaseSteps.indexOf(id) - 1;
  progress.hidden = index < 0;
  for (const step of progress.children) {
    const position = Number(step.dataset.checkoutIndex);
    step.classList.toggle("step-done", index > position);
    if (position === index) step.setAttribute("aria-current", "step");
    else step.removeAttribute("aria-current");
  }

  if (history) renderAppHistory();
  if (staff) deliveryPreview.renderStaff();
  if (heading) {
    const title = byId(heading);
    title.focus({ preventScroll: true });
    title.scrollIntoView({ block: "nearest" });
  }
}

function openAppHistory(event) {
  showStep("app-history", event.currentTarget.id === "open-tracking-from-panel" ? undefined : "app-history-title");
}

byId("start-app-demo").addEventListener("click", () => {
  showStep("catalogo-app", "app-catalog-heading");
  byId("catalogo-app").closest(".phone-shell").scrollIntoView({ block: "start" });
});
byId("app-nav-shop").addEventListener("click", () => {
  const destination = currentPurchaseStep === "success-step" ? "catalogo-app" : currentPurchaseStep;
  showStep(destination, purchaseHeadings[destination]);
});
for (const id of ["app-nav-history", "follow-order", "open-tracking-from-panel"]) {
  byId(id).addEventListener("click", openAppHistory);
}

byId("app-nav-staff").addEventListener("click", () => showStep("staff-app", "staff-title"));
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

function itemRows(items, withPhoto = false) {
  return items.map((item) => {
    const row = element("li");
    if (withPhoto) row.append(photo(item));
    const description = element("span");
    description.append(
      element("strong", `${item.name} (${item.size})`),
      element("small", `${item.quantity} × ${money(item.cents)}`),
    );
    row.append(description, element("strong", money(item.subtotal)));
    return row;
  });
}

function renderReview(order) {
  byId("review-items").replaceChildren(...itemRows(order.items, true));
  byId("review-total").textContent = money(order.total);
  byId("review-delivery").replaceChildren(
    element("strong", "Entrega"),
    element("span", order.name),
    element("span", [order.address, order.region, order.locality].filter(Boolean).join(" · ")),
    element("span", `Pagamento: ${order.payment}`),
  );
  byId("order-message").textContent = orderMessage(order);
  byId("review-message-details").open = false;
}

const deliveryStages = statuses.filter((status) => status !== "Cancelado");
function orderTimeline(currentStatus) {
  if (currentStatus === "Cancelado") {
    return element("p", "A entrega deste pedido foi cancelada na demonstração.", "tracking-canceled");
  }
  const timeline = element("ol", undefined, "order-timeline");
  timeline.setAttribute("aria-label", "Andamento da entrega");
  const current = deliveryStages.indexOf(currentStatus);
  for (const [index, status] of deliveryStages.entries()) {
    const stage = element("li");
    const dot = element("span", index < current ? "✓" : String(index + 1), "tracking-dot");
    dot.setAttribute("aria-hidden", "true");
    if (index < current) stage.classList.add("stage-done");
    if (index === current) stage.setAttribute("aria-current", "step");
    stage.append(dot, element("span", status));
    timeline.append(stage);
  }
  return timeline;
}

function historyOrder(order) {
  const card = element("article", undefined, "history-order");
  const header = element("div", undefined, "history-order-header");
  const status = element("span", order.status, "history-status");
  status.dataset.status = order.status;
  header.append(element("h4", `Pedido #${order.id}`), status);
  const list = element("ul", undefined, "phone-items");
  list.append(...itemRows(order.items));
  list.setAttribute("aria-label", "Itens do pedido");
  const total = element("div", undefined, "phone-total");
  total.append(element("strong", "Total"), element("strong", money(order.total)));
  card.append(header, orderTimeline(order.status), list, total);
  return card;
}

function renderAppHistory() {
  const orders = store.listPlaced();
  byId("app-history-empty").hidden = orders.length > 0;
  byId("app-history-list").replaceChildren(...orders.map(historyOrder));
}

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
  renderReview(review);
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
    element("p", [order.address, order.locality].filter(Boolean).join(" · ")),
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
    if (!byId("app-history").hidden) renderAppHistory();
    if (!byId("staff-app").hidden) deliveryPreview.renderStaff();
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
  byId("open-tracking-from-panel").hidden = !recent;
  highlight.textContent = recent ? `Pedido da demonstração #${recent.id} · ${recent.status}` : "";
  byId("orders-empty").hidden = orders.length !== 0;
}

const adminButtons = document.querySelectorAll("[data-admin-view]");
function selectAdminView(view) {
  byId("orders-view").hidden = view !== "orders";
  byId("admin-catalog-view").hidden = view !== "catalog";
  byId("admin-staff-view").hidden = view !== "staff";
  if (view === "staff") deliveryPreview.renderDispatch();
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

const deliveryPreview = mountDeliveryPreview(store, element, () => {
  renderOrders();
  if (!byId("app-history").hidden) renderAppHistory();
});

appendOptions(form.elements.payment, payments);
renderCart();
renderOrders();
showManagement(0);
