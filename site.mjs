import { money, products, regions } from "./demo.mjs";
import { renderIcons } from "./icons.mjs";

const descriptions = {
  gas: "Botijão de gás de cozinha de 13 kg.",
  agua: "Galão retornável de água mineral de 20 litros.",
};

const catalog = document.getElementById("company-products");
for (const product of products) {
  const card = document.createElement("article");
  card.className = "company-product";
  const photo = document.createElement("span");
  photo.className = `product-photo photo-${product.id}`;
  photo.setAttribute("aria-hidden", "true");
  const details = document.createElement("div");
  const title = document.createElement("h3");
  title.textContent = product.name;
  const description = document.createElement("p");
  description.textContent = descriptions[product.id] ?? product.size;
  const price = document.createElement("strong");
  price.className = "price";
  price.textContent = money(product.cents);
  const order = document.createElement("a");
  order.className = "button company-accent";
  order.href = `./?produto=${encodeURIComponent(product.id)}#app`;
  order.textContent = "Pedir no app";
  order.setAttribute("aria-label", `Pedir ${product.name} no app`);
  details.append(title, description, price, order);
  card.append(photo, details);
  catalog.append(card);
}

const areaForm = document.getElementById("company-area");
const neighborhoods = document.getElementById("company-neighborhood");
const otherNeighborhood = neighborhoods.querySelector('[value="outro"]');
for (const region of regions) {
  neighborhoods.add(new Option(region, region), otherNeighborhood);
}
const result = document.getElementById("company-area-result");
neighborhoods.addEventListener("change", () => {
  result.hidden = true;
  result.textContent = "";
});
areaForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const region = neighborhoods.value;
  result.textContent = regions.includes(region)
    ? `${region} está entre os bairros atendidos nesta demonstração.`
    : "Esse bairro está fora da cobertura de exemplo. A área oficial ainda será confirmada.";
  result.hidden = false;
});

renderIcons();
