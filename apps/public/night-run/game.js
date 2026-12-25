export const nights = 30;
export const credit = 10000;
export const goods = [
  { name: "Weed", normal: 75 },
  { name: "Shrooms", normal: 160 },
  { name: "Acid", normal: 320 },
  { name: "Speed", normal: 480 },
  { name: "Ecstasy", normal: 850 },
  { name: "Cocaine", normal: 1750 },
];

export const stations = [
  { name: "Chinatown", line: "D", color: "#ff914a" },
  { name: "Harlem", line: "A", color: "#569dff" },
  { name: "The Bronx", line: "4", color: "#49db8e" },
  { name: "Queens", line: "7", color: "#c387ff" },
  { name: "Brooklyn", line: "2", color: "#ff6676" },
  { name: "Coney Island", line: "N", color: "#ffcf50" },
];

const dollars = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0,
});
export const money = value => dollars.format(value);
export const total = game => game.bag.reduce((sum, slot) => sum + slot.qty, 0);
export const inventory = game => game.bag.reduce((sum, slot, i) => sum + slot.qty * game.prices[i], 0);
export const interest = game => Math.ceil(game.debt / 20);
export const finished = game => game.settled || !game.health;

function log(game, text) {
  game.log.unshift({ night: game.night, text });
  if (game.log.length > 150) game.log.pop();
}

export function newRun() {
  return {
    night: 1, station: 0, cash: 2000, debt: 5000, capacity: 40, health: 5,
    prices: [52, 205, 265, 580, 710, 1920],
    bag: goods.map(() => ({ qty: 0, cost: 0 })),
    tip: { station: 1, item: 0, price: 110 },
    encounter: null, settled: false,
    log: [{ night: 1, text: "You owe Vic $5,000. Pay him in 30 nights or lose your club." }],
  };
}

export function limit(game, action, item) {
  if (finished(game) || game.encounter) return 0;
  switch (action) {
    case "buy": return Math.min(game.capacity - total(game), Math.floor(game.cash / game.prices[item]));
    case "sell": return game.bag[item].qty;
    case "repay": return Math.min(game.cash, game.debt);
    case "borrow": return Math.max(0, credit - game.debt);
    default: return 0;
  }
}

export function transact(game, action, qty, item) {
  if (!Number.isSafeInteger(qty) || qty < 1 || qty > limit(game, action, item)) return;
  if (action === "repay" || action === "borrow") {
    const amount = action === "repay" ? -qty : qty;
    game.cash += amount;
    game.debt += amount;
    log(game, amount > 0 ? `Borrowed ${money(qty)} from Vic.` :
      game.debt ? `Paid Vic ${money(qty)}. You still owe ${money(game.debt)}.` :
        "Vic handed back the keys. You’re debt-free!");
    return;
  }
  const slot = game.bag[item];
  const price = game.prices[item];
  const buying = action === "buy";
  const amount = qty * price;
  slot.cost += buying ? amount : -Math.round(qty * slot.cost / slot.qty);
  slot.qty += buying ? qty : -qty;
  game.cash += buying ? -amount : amount;
  log(game, `${buying ? "Bought" : "Sold"} ${qty} × ${goods[item].name} at ${money(price)} each for ${money(amount)}.`);
}

function newTip(game, random) {
  if (game.night === nights || game.night % 3 !== 1) return null;
  const item = Math.floor(random() * goods.length);
  const offset = 1 + Math.floor(random() * (stations.length - 1));
  return {
    station: (game.station + offset) % stations.length, item,
    price: Math.round(goods[item].normal * (1.65 + random() * 0.6)),
  };
}

function market(game, random) {
  const { station, tip } = game;
  game.prices = goods.map(({ normal }, item) => {
    const local = (item + station) % goods.length;
    const factor = local === 0 ? 0.7 : local === 1 ? 1.3 : 1;
    return Math.round(normal * (0.58 + random() * 0.84) * factor);
  });
  if (tip?.station === station) {
    game.prices[tip.item] = tip.price;
    return `The tip paid off! ${goods[tip.item].name} is going for ${money(tip.price)}.`;
  }
  const item = Math.floor(random() * goods.length);
  const { name, normal } = goods[item];
  const roll = random();
  if (roll < 0.25) {
    game.prices[item] = Math.round(normal * 0.35);
    return `A new shipment just landed. ${name} prices crashed.`;
  }
  if (roll < 0.5) {
    game.prices[item] = Math.round(normal * 2.4);
    return `Everyone’s looking for ${name}. Prices just spiked!`;
  }
  return `You’re in ${stations[station].name}. The market is open.`;
}

function encounter(game, random) {
  if (game.night < 3 || game.night === nights) return null;
  const roll = random();
  if (roll < 0.13 && total(game)) return "patrol";
  if (roll < 0.23 && game.cash) return "mugger";
  if (roll < 0.37 && game.health < 5) return "clinic";
  if (roll < 0.5 && game.capacity < 100 && game.cash >= 1500) return "bag";
  return null;
}

export function travel(game, station, random = Math.random) {
  if (finished(game) || game.encounter || game.night >= nights ||
      !stations[station] || station === game.station) return;
  game.station = station;
  game.night++;
  const charge = interest(game);
  game.debt += charge;
  if (charge) log(game, `Vic added ${money(charge)} interest. Debt is now ${money(game.debt)}.`);
  const report = market(game, random);
  if (!total(game) && game.cash < Math.min(...game.prices)) {
    game.cash += 250;
    log(game, "You worked the door at the club for $250.");
  } else {
    log(game, report);
  }
  game.tip = newTip(game, random);
  game.encounter = encounter(game, random);
}

export function offer(game) {
  switch (game.encounter) {
    case "patrol": {
      const item = game.bag.findIndex(slot => slot.qty);
      const qty = Math.ceil(game.bag[item].qty / 3);
      return {
        title: "Platform patrol",
        text: "A flashlight sweeps the train. Ditch part of your stash or jump the turnstile and take a hit.",
        label: `Drop ${qty} × ${goods[item].name}`, alternative: "Run · −1 HP", qty, item,
      };
    }
    case "mugger": {
      const price = Math.ceil(game.cash / 8);
      return {
        title: "Stickup",
        text: "Two silhouettes block the exit. Give up some cash or fight your way through.",
        label: `Pay ${money(price)}`, alternative: "Fight · −1 HP", price,
      };
    }
    case "bag":
      return {
        title: "Bigger bag",
        text: "A vendor on the platform has a surplus duffel. It’ll fit 10 more units.",
        label: "Buy · $1,500", alternative: "Pass", price: 1500,
      };
    case "clinic":
      return {
        title: "Night clinic",
        text: "The club’s old medic can patch you up. Recover one heart for $400.",
        label: "Heal · $400", alternative: "Pass", price: 400,
      };
  }
}

export function resolve(game, accept) {
  const deal = offer(game);
  if (!deal || finished(game) || (accept && deal.price > game.cash)) return;
  const kind = game.encounter;
  game.encounter = null;
  if (accept) {
    game.cash -= deal.price ?? 0;
    if (kind === "patrol") {
      const slot = game.bag[deal.item];
      slot.cost -= Math.round(slot.cost * deal.qty / slot.qty);
      slot.qty -= deal.qty;
    }
    if (kind === "clinic") game.health++;
    if (kind === "bag") game.capacity += 10;
  } else if (kind === "patrol" || kind === "mugger") {
    game.health--;
  }
  log(game, `${deal.title} — ${accept ? deal.label : deal.alternative}.`);
}

export function settle(game) {
  if (finished(game) || game.encounter || game.night !== nights) return;
  game.cash += inventory(game);
  game.bag = goods.map(() => ({ qty: 0, cost: 0 }));
  const payment = Math.min(game.cash, game.debt);
  game.cash -= payment;
  game.debt -= payment;
  game.settled = true;
  log(game, game.debt ? "Vic took the club." : "The club is yours again!");
}
