import { createDeliveryDemo, localDate } from "./delivery-demo.mjs";

export const products = Object.freeze([
  Object.freeze({ id: "gas", name: "Gás de cozinha", size: "13 kg", cents: 10500 }),
  Object.freeze({ id: "agua", name: "Água mineral", size: "20 litros", cents: 1600 }),
]);

export const regions = Object.freeze(["Centro", "Jardim das Flores", "Vila Nova"]);
export const payments = Object.freeze(["Pix na entrega", "Cartão na entrega", "Dinheiro na entrega"]);
export const statuses = Object.freeze(["Recebido", "Em rota", "Entregue", "Cancelado"]);
export const maxQuantity = 9;

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const money = (cents) => brl.format(cents / 100);

export const managementModules = [
  { title: "Contas a pagar", summary: "Organize despesas e obrigações antes do vencimento.", examples: ["Fornecedores e despesas recorrentes", "Vencimentos e baixas de pagamento"] },
  { title: "Controle de estoque", summary: "Acompanhe o saldo de gás e água disponível para venda.", examples: ["Entradas, saídas e ajustes", "Histórico de movimentações por produto"] },
  { title: "Controle de fiados", summary: "Veja o saldo das compras a prazo por cliente.", examples: ["Vendas fiadas e saldo em aberto", "Recebimentos parciais ou integrais"] },
  { title: "Fluxo de caixa e vendas", summary: "Consulte o que foi vendido e o dinheiro que entrou ou saiu em cada período.", examples: ["Vendas por dia e forma de pagamento", "Entradas, saídas e saldo do caixa"] },
  { title: "Preço por produto", summary: "Defina os preços do catálogo e preserve o valor das vendas antigas.", examples: ["Preço de venda de gás e água", "Histórico dos valores praticados"] },
  { title: "Contas a receber", summary: "Controle valores pendentes e vincule as baixas às vendas que os originaram.", examples: ["Valores em aberto por vencimento", "Vínculo com fiados e recebimentos"] },
  { title: "Controle de combustível", summary: "Acompanhe os custos dos veículos usados para entregar os pedidos.", examples: ["Valor, litros e quilometragem", "Abastecimentos agrupados por veículo"] },
];

export function productFromSearch(search) {
  const ids = new URLSearchParams(search).getAll("produto");
  if (ids.length !== 1) return null;
  return products.find((product) => product.id === ids[0])?.id ?? null;
}

export function changeQuantity(cart, productId, delta) {
  if (!products.some((product) => product.id === productId) || !Number.isInteger(delta)) return cart;
  const amount = Math.min(maxQuantity, Math.max(0, (cart[productId] ?? 0) + delta));
  return { ...cart, [productId]: amount };
}

export function getCart(cart) {
  const items = products.flatMap((product) => {
    const quantity = cart[product.id];
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxQuantity) return [];
    return [{ ...product, quantity, subtotal: product.cents * quantity }];
  });
  return { items, total: items.reduce((sum, item) => sum + item.subtotal, 0) };
}

export function reviewOrder(cart, details) {
  const { items, total } = getCart(cart);
  const name = String(details.name ?? "").trim();
  const address = String(details.address ?? "").trim();
  const locality = String(details.locality ?? "").trim();
  const { region, payment } = details;

  if (items.length === 0) throw new Error("Adicione um produto ao carrinho.");
  if (name.length < 2 || name.length > 60) throw new Error("Informe um nome entre 2 e 60 caracteres.");
  if (address.length < 4 || address.length > 100) throw new Error("Informe o endereço e o número da entrega.");
  if (locality.length > 60) throw new Error("Informe cidade, UF ou CEP em até 60 caracteres.");
  if (!regions.includes(region)) throw new Error("Selecione um bairro atendido.");
  if (!payments.includes(payment)) throw new Error("Selecione uma forma de pagamento disponível.");

  return Object.freeze({
    name, address, locality, region, payment, total,
    items: Object.freeze(items.map(Object.freeze)),
  });
}

export const orderItemsText = (items) => items.map((item) => `${item.quantity} × ${item.name}`).join(", ");

export function orderMessage(order) {
  const productsText = order.items.map((item) => `${item.quantity} × ${item.name} (${item.size}) · ${money(item.subtotal)}`);
  return [
    "Olá! Gostaria de fazer um pedido.",
    "",
    ...productsText,
    "",
    `Total dos itens: ${money(order.total)}`,
    `Nome: ${order.name}`,
    `Endereço: ${order.address}`,
    `Bairro: ${order.region}`,
    ...(order.locality ? [`Cidade/UF ou CEP: ${order.locality}`] : []),
    `Pagamento: ${order.payment}`,
  ].join("\n");
}

function seedOrder(id, name, region, cart, status, address = "Rua Exemplo, 120", locality = "") {
  return {
    id, status,
    ...reviewOrder(cart, { name, region, address, locality, payment: payments[0] }),
  };
}

export function createDemoStore(today = localDate()) {
  const orders = [
    seedOrder(1048, "Cliente Demo 03", regions[0], { gas: 1 }, "Em rota", "Praça da Sé", "São Paulo - SP"),
    seedOrder(1047, "Cliente Demo 02", regions[0], { agua: 2 }, "Recebido", "Praça Pátio do Colégio, 2", "São Paulo - SP"),
    seedOrder(1046, "Cliente Demo 01", regions[2], { gas: 1, agua: 1 }, "Entregue"),
  ];
  const submitted = new WeakMap();
  const placedIds = new Set();
  let nextId = 1049;
  return {
    staff: createDeliveryDemo(orders, today),
    list(status = "") {
      return orders.filter((order) => !status || order.status === status).map((order) => ({ ...order }));
    },
    listPlaced() {
      return orders.filter((order) => placedIds.has(order.id)).map((order) => ({ ...order }));
    },
    submit(review) {
      if (submitted.has(review)) return { ...submitted.get(review) };
      const order = { ...review, id: nextId++, status: "Recebido" };
      submitted.set(review, order);
      placedIds.add(order.id);
      orders.unshift(order);
      return { ...order };
    },
    changeStatus(id, status) {
      const order = orders.find((entry) => entry.id === id);
      if (!order || !statuses.includes(status)) return false;
      order.status = status;
      return true;
    },
  };
}
