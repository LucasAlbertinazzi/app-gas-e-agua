const maxStopsPerLink = 4;
const maxUrlLength = 2048;

export function deliveryDestination(order) {
  const address = order.address?.trim();
  if (!address) return "";
  return [address, order.region?.trim(), order.locality?.trim(), "Brasil"]
    .filter(Boolean)
    .join(", ")
    .replaceAll("|", ", ");
}

export function mapsDirections(destinations) {
  if (!destinations.length || destinations.length > maxStopsPerLink || destinations.some((place) => !place)) return null;
  const url = new URL("https://www.google.com/maps/dir/");
  url.searchParams.set("api", "1");
  url.searchParams.set("destination", destinations.at(-1));
  url.searchParams.set("dir_action", "navigate");
  if (destinations.length > 1) url.searchParams.set("waypoints", destinations.slice(0, -1).join("|"));
  return url.href.length <= maxUrlLength ? url.href : null;
}

export function deliveryRouteLinks(orders) {
  const legs = [];
  let skipped = 0;
  let destinations = [];
  let href = null;

  for (const order of orders) {
    if (!["Recebido", "Em rota"].includes(order.status)) continue;
    const destination = deliveryDestination(order);
    const direct = mapsDirections([destination]);
    if (!direct) {
      skipped++;
      continue;
    }

    const candidate = [...destinations, destination];
    const combined = mapsDirections(candidate);
    if (combined) {
      destinations = candidate;
      href = combined;
    } else {
      legs.push({ href, stops: destinations.length });
      destinations = [destination];
      href = direct;
    }
  }

  if (href) legs.push({ href, stops: destinations.length });
  return { legs, skipped };
}
