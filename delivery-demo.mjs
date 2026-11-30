export const sampleEmployee = Object.freeze({
  name: "Entregador Demo", username: "entregador", password: "rota123",
});

export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function validDate(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const parsed = new Date(`${day}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
}

function publicEmployee({ name, username, active }) {
  return { name, username, active };
}

export function createDeliveryDemo(orders, today) {
  const employees = new Map([[sampleEmployee.username, { ...sampleEmployee, active: true }]]);
  const sessions = new Map();
  const assignments = new Map([
    [1048, { username: sampleEmployee.username, day: today, position: 1 }],
    [1047, { username: sampleEmployee.username, day: today, position: 2 }],
  ]);
  const incidents = new Map();

  function sessionEmployee(token) {
    const employee = employees.get(sessions.get(token));
    return employee?.active ? employee : null;
  }

  function route(day, username) {
    return [...assignments.entries()]
      .filter(([, item]) => item.day === day && (!username || item.username === username))
      .sort(([, left], [, right]) => left.username.localeCompare(right.username) || left.position - right.position)
      .map(([orderId, item]) => {
        const order = orders.find((entry) => entry.id === orderId);
        return { ...order, ...item, employee: employees.get(item.username).name, incident: incidents.get(orderId) ?? "" };
      });
  }

  return {
    listEmployees() {
      return [...employees.values()].map(publicEmployee);
    },
    createEmployee(input) {
      const name = String(input.name ?? "").trim();
      const username = String(input.username ?? "").trim().toLowerCase();
      const password = String(input.password ?? "");
      if (name.length < 2 || name.length > 50) throw new Error("Informe um nome fictício entre 2 e 50 caracteres.");
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw new Error("Use de 3 a 30 letras sem acento, números, pontos, hífens ou sublinhados no usuário.");
      if (password.trim().length < 6 || password.length > 40) throw new Error("Use uma senha fictícia entre 6 e 40 caracteres.");
      if (employees.has(username)) throw new Error("Já existe um funcionário com esse usuário.");
      const employee = { name, username, password, active: true };
      employees.set(username, employee);
      return publicEmployee(employee);
    },
    setEmployeeActive(username, active) {
      const employee = employees.get(username);
      if (!employee) return false;
      employee.active = active;
      if (!active) {
        for (const [token, owner] of sessions) if (owner === username) sessions.delete(token);
      }
      return true;
    },
    signIn(username, password) {
      const employee = employees.get(String(username).trim().toLowerCase());
      if (!employee?.active || employee.password !== password) return null;
      const token = Symbol("funcionario");
      sessions.set(token, employee.username);
      return token;
    },
    session(token) {
      const employee = sessionEmployee(token);
      return employee ? publicEmployee(employee) : null;
    },
    signOut(token) {
      sessions.delete(token);
    },
    assignment(orderId) {
      const item = assignments.get(orderId);
      return item ? { ...item } : null;
    },
    assign(orderId, input) {
      const { username, day } = input;
      const position = Number(input.position);
      const order = orders.find((entry) => entry.id === orderId);
      if (!order || ["Entregue", "Cancelado"].includes(order.status)) throw new Error("Selecione um pedido em aberto.");
      if (!employees.get(username)?.active) throw new Error("Selecione um funcionário ativo.");
      if (!validDate(day)) throw new Error("Informe uma data válida.");
      if (!Number.isInteger(position) || position < 1 || position > 99) throw new Error("Informe uma parada entre 1 e 99.");
      for (const [id, item] of assignments) {
        if (id !== orderId && item.username === username && item.day === day && item.position === position) {
          throw new Error("Essa parada já está ocupada na rota do funcionário para a data.");
        }
      }
      assignments.set(orderId, { username, day, position });
    },
    routes(day) {
      return route(day);
    },
    agenda(token, day) {
      const employee = sessionEmployee(token);
      return employee ? route(day, employee.username) : [];
    },
    act(token, orderId, action, note = "") {
      const employee = sessionEmployee(token);
      const order = orders.find((entry) => entry.id === orderId);
      if (!employee || !order || assignments.get(orderId)?.username !== employee.username) {
        throw new Error("A entrega não está disponível para este usuário.");
      }
      if (action === "start" && order.status === "Recebido") {
        order.status = "Em rota";
      } else if (action === "deliver" && order.status === "Em rota") {
        order.status = "Entregue";
      } else if (action === "incident" && ["Recebido", "Em rota"].includes(order.status)) {
        const description = String(note).trim();
        if (description.length < 3 || description.length > 240) throw new Error("Descreva a ocorrência em 3 a 240 caracteres.");
        incidents.set(orderId, description);
      } else {
        throw new Error("Essa ação não está disponível para o status atual.");
      }
    },
  };
}
