import { localDate, sampleEmployee } from "./delivery-demo.mjs";
import { orderItemsText } from "./demo.mjs";
import { deliveryDestination, deliveryRouteLinks, mapsDirections } from "./maps.mjs";

export function mountDeliveryPreview(store, element, refreshOrders) {
  const get = (id) => document.getElementById(id);
  const { staff } = store;
  const today = localDate();
  const staffDay = get("staff-day");
  const dispatchDay = get("dispatch-day");
  const assignForm = get("assign-order-form");
  const createForm = get("create-staff-form");
  const loginForm = get("staff-login");
  let token = null;

  staffDay.value = today;
  dispatchDay.value = today;
  assignForm.elements.day.value = today;
  assignForm.elements.position.value = "1";

  function message(id, text = "", error = false) {
    const notice = get(id);
    notice.hidden = !text;
    notice.textContent = text;
    notice.classList.toggle("error", error);
  }

  function mapsLink(text, href, className) {
    const link = element("a", text, className);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function renderRoute(orders) {
    const panel = get("staff-map-route");
    const { legs, skipped } = deliveryRouteLinks(orders);
    const showRoute = legs.length > 1 || (legs[0]?.stops ?? 0) > 1;
    panel.hidden = !showRoute && skipped === 0;
    panel.replaceChildren();
    if (panel.hidden) return;
    panel.append(element("strong", "Rota das entregas"));
    if (showRoute) {
      panel.append(element("p", "Abre as paradas pendentes na ordem definida pelo painel."));
      const buttons = element("div", undefined, "staff-route-links");
      const multiple = legs.length > 1;
      legs.forEach(({ href, stops }, index) => {
        const label = multiple
          ? `Abrir trecho ${index + 1} · ${stops} ${stops === 1 ? "parada" : "paradas"}`
          : "Abrir rota no Google Maps";
        buttons.append(mapsLink(label, href, "button phone-accent staff-map-link"));
      });
      panel.append(buttons);
    }
    if (skipped) panel.append(element("p", "Confira os endereços das paradas sem link para o mapa.", "error"));
  }

  function renderStaff() {
    const previousSession = token;
    const employee = staff.session(token);
    if (!employee) token = null;
    loginForm.hidden = Boolean(employee);
    get("staff-agenda").hidden = !employee;
    const stops = get("staff-stops");
    stops.replaceChildren();
    if (!employee) {
      renderRoute([]);
      if (previousSession) message("staff-login-error", "O acesso foi desativado pelo administrador.", true);
      return;
    }
    get("staff-name").textContent = employee.name;
    const list = staff.agenda(token, staffDay.value);
    renderRoute(list);
    if (!list.length) {
      stops.append(element("p", "Nenhuma entrega atribuída para esta data.", "staff-empty"));
      return;
    }
    stops.append(...list.map(stopCard));
  }

  function executeStop(order, action, description) {
    try {
      staff.act(token, order.id, action, description);
      refreshOrders();
      renderStaff();
      renderDispatch();
      message("staff-action-message", action === "incident"
        ? `Ocorrência registrada no pedido #${order.id}.`
        : `Status do pedido #${order.id} atualizado.`);
      const notice = get("staff-action-message");
      notice.tabIndex = -1;
      notice.focus({ preventScroll: true });
    } catch (error) {
      message("staff-action-message", error.message, true);
    }
  }

  function stopCard(order) {
    const card = element("article", undefined, "staff-stop");
    const header = element("div", undefined, "staff-stop-head");
    const status = element("span", order.status, "history-status");
    status.dataset.status = order.status;
    header.append(element("h4", `Parada ${order.position} · Pedido #${order.id}`), status);
    const address = element("p", [order.address, order.region, order.locality].filter(Boolean).join(" · "), "staff-address");
    card.append(header, address, element("p", orderItemsText(order.items)));
    const href = mapsDirections([deliveryDestination(order)]);
    if (href) {
      const link = mapsLink("Abrir no Google Maps", href, "button button-outline staff-map-link");
      link.setAttribute("aria-label", `Abrir pedido #${order.id} no Google Maps`);
      card.append(link);
    } else {
      card.append(element("p", "Confira o endereço para abrir no mapa.", "error"));
    }
    if (order.incident) card.append(element("p", `Ocorrência: ${order.incident}`, "staff-incident"));
    if (order.status === "Recebido" || order.status === "Em rota") {
      const actions = element("div", undefined, "staff-stop-actions");
      const isReceived = order.status === "Recebido";
      const button = element("button", isReceived ? "Iniciar entrega" : "Confirmar entrega", "button");
      button.type = "button";
      button.addEventListener("click", () => executeStop(order, isReceived ? "start" : "deliver"));
      const occurrence = element("details", undefined, "staff-occurrence");
      const form = element("form");
      const label = element("label", "Descrição da ocorrência");
      const field = element("textarea");
      field.id = `staff-note-${order.id}`;
      field.rows = 2;
      field.required = true;
      field.minLength = 3;
      field.maxLength = 240;
      label.htmlFor = field.id;
      const save = element("button", "Salvar ocorrência", "button button-outline");
      save.type = "submit";
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        executeStop(order, "incident", field.value);
      });
      form.append(label, field, save);
      occurrence.append(element("summary", "Registrar ocorrência"), form);
      actions.append(button, occurrence);
      card.append(actions);
    }
    return card;
  }

  get("staff-sample").addEventListener("click", () => {
    loginForm.elements.username.value = sampleEmployee.username;
    loginForm.elements.password.value = sampleEmployee.password;
    message("staff-login-error");
  });
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    token = staff.signIn(loginForm.elements.username.value, loginForm.elements.password.value);
    if (!token) {
      message("staff-login-error", "Usuário ou senha inválidos ou acesso desativado.", true);
      return;
    }
    loginForm.reset();
    message("staff-login-error");
    message("staff-action-message");
    staffDay.value = today;
    renderStaff();
    staffDay.focus({ preventScroll: true });
  });
  get("staff-logout").addEventListener("click", () => {
    staff.signOut(token);
    token = null;
    renderStaff();
    loginForm.elements.username.focus({ preventScroll: true });
  });
  staffDay.addEventListener("change", () => {
    message("staff-action-message");
    renderStaff();
  });

  function fillOptions(select, placeholder, options) {
    const selected = select.value;
    select.replaceChildren(new Option(placeholder, ""), ...options.map(([label, value]) => new Option(label, value)));
    if (options.some(([, value]) => value === selected)) select.value = selected;
  }

  function renderDispatch() {
    const employees = staff.listEmployees();
    const orders = store.list().filter(({ status }) => !["Entregue", "Cancelado"].includes(status));
    fillOptions(assignForm.elements.order, "Selecione um pedido", orders.map((order) => [`#${order.id} · ${order.region}`, String(order.id)]));
    fillOptions(assignForm.elements.username, "Selecione um funcionário", employees.filter(({ active }) => active).map(({ name, username }) => [name, username]));
    const rows = employees.map((employee) => {
      const row = element("li");
      const identity = element("div");
      identity.append(element("strong", employee.name), element("small", `${employee.username} · ${employee.active ? "Ativo" : "Desativado"}`));
      const toggle = element("button", employee.active ? "Desativar" : "Reativar", "text-button");
      toggle.type = "button";
      toggle.setAttribute("aria-label", `${toggle.textContent} ${employee.name}`);
      toggle.addEventListener("click", () => {
        staff.setEmployeeActive(employee.username, !employee.active);
        renderDispatch();
        renderStaff();
        message("create-staff-message", employee.active ? "Acesso desativado." : "Acesso reativado.");
      });
      row.append(identity, toggle);
      return row;
    });
    get("dispatch-employees").replaceChildren(...rows);
    renderRoutes();
  }

  function renderRoutes() {
    const stops = staff.routes(dispatchDay.value);
    const rows = stops.map((order) => {
      const row = element("li");
      const route = element("div");
      route.append(
        element("strong", `${order.employee} · parada ${order.position} · #${order.id}`),
        element("small", [order.address, order.region, order.locality].filter(Boolean).join(" · ")),
      );
      if (order.incident) route.append(element("small", `Ocorrência: ${order.incident}`));
      row.append(route, element("span", order.status, "dispatch-status"));
      return row;
    });
    get("dispatch-routes").replaceChildren(...(rows.length ? rows : [element("li", "Nenhuma entrega programada para esta data.")]));
  }

  createForm.addEventListener("submit", (event) => {
    event.preventDefault();
    try {
      const employee = staff.createEmployee(Object.fromEntries(new FormData(createForm)));
      createForm.reset();
      renderDispatch();
      message("create-staff-message", `Acesso criado para ${employee.username}.`);
    } catch (error) {
      message("create-staff-message", error.message, true);
    }
  });
  assignForm.elements.order.addEventListener("change", () => {
    const assignment = staff.assignment(Number(assignForm.elements.order.value));
    assignForm.elements.username.value = assignment?.username ?? "";
    assignForm.elements.day.value = assignment?.day ?? dispatchDay.value ?? today;
    assignForm.elements.position.value = assignment?.position ?? "1";
    message("assign-order-message");
  });
  assignForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(assignForm));
    try {
      staff.assign(Number(fields.order), fields);
      dispatchDay.value = fields.day;
      renderDispatch();
      renderStaff();
      message("assign-order-message", `Pedido #${fields.order} atribuído na parada ${fields.position}.`);
    } catch (error) {
      message("assign-order-message", error.message, true);
    }
  });
  dispatchDay.addEventListener("change", renderRoutes);
  return { renderStaff, renderDispatch };
}
