import {
  credit, finished, goods, interest, inventory, limit, money, newRun, nights,
  offer, resolve, settle, stations, total, transact, travel,
} from "./game.js";

const byId = id => document.getElementById(id);
const dialog = byId("dialog");
const pad = number => String(number).padStart(2, "0");
const sprite = name => `<i class="sprite ${name}" aria-hidden="true"></i>`;
const storageKey = "night-run.v1";

function load() {
  try {
    const save = JSON.parse(localStorage.getItem(storageKey));
    if (save?.game?.bag?.length === goods.length && stations[save.game.station]) return save;
  } catch {
    byId("storage-error").hidden = false;
  }
  return { game: newRun(), best: null };
}

const save = load();
let game = save.game;

function renderMarket() {
  byId("location").textContent = stations[game.station].name;
  byId("goods").innerHTML = goods.map(({ name, normal }, i) => {
    const price = game.prices[i];
    const trend = price === normal ? "normal" : price < normal ? "below" : "above";
    const owned = game.bag[i].qty;
    return `<tr>
      <th scope="row"><div>${sprite(name.toLowerCase())}${name}</div></th>
      <td><div class="price" title="${name} usually costs ${money(normal)}">
        ${money(price)}<span class="trend ${trend}" role="img" aria-label="${trend} average"></span>
      </div></td>
      <td class="${owned ? "held" : ""}">${owned}</td>
      <td><div class="actions">
        <button class="buy" aria-label="Buy ${name}" data-action="buy" data-item="${i}" ${limit(game, "buy", i) ? "" : "disabled"}>Buy</button>
        <button class="sell" aria-label="Sell ${name}" data-action="sell" data-item="${i}" ${owned ? "" : "disabled"}>Sell</button>
      </div></td>
    </tr>`;
  }).join("");
}

function stationButtons() {
  return stations.map(({ name, line, color }, i) => {
    const here = game.station === i;
    return `<button class="station" data-station="${i}" ${here ? 'disabled aria-current="location"' : ""}>
      <span class="line" style="--line:${color}">${line}</span>${name}
      ${here ? '<span class="here">Here</span>' : '<span class="arrow"></span>'}
    </button>`;
  }).join("");
}

function renderSubway() {
  const last = game.night === nights;
  byId("time").textContent = last ? "Last night" : "+1 night";
  byId("ride").innerHTML = sprite("train") + (last ? "Settle up" : "Subway <small>+1 night</small>");
  byId("stations").innerHTML = last ?
    `<div class="last"><p>Last train’s gone. Sell your stash and settle up with Vic.</p>
      <button class="primary" id="settle">Settle up</button></div>` : stationButtons();
}

function renderWire() {
  byId("message").textContent = game.log[0].text;
  const tip = game.tip;
  const wire = byId("tip");
  if (tip) {
    wire.textContent = `Tomorrow in ${stations[tip.station].name} · ${goods[tip.item].name} ${money(tip.price)}`;
  } else if (game.night === nights) {
    wire.textContent = "Settle up to sell everything at tonight’s prices and pay your debt.";
  } else if (game.debt) {
    wire.textContent = `Vic adds ${money(interest(game))} in interest on your next ride.`;
  } else {
    wire.textContent = "The club is safe. Keep trading to beat your best score.";
  }
}

function render() {
  byId("night").innerHTML = `${pad(game.night)} <small>/ ${nights}</small>`;
  byId("cash").textContent = money(game.cash);
  byId("debt").textContent = money(game.debt);
  byId("stash").innerHTML = `${total(game)} <small>/ ${game.capacity}</small>`;
  byId("health").ariaLabel = `${game.health} of 5 hearts`;
  byId("health").innerHTML = sprite("heart").repeat(game.health) + sprite("heart empty").repeat(5 - game.health);
  renderMarket();
  renderSubway();
  renderWire();
  if (game.encounter) showEncounter();
  if (finished(game)) showResult();
}

function update() {
  dialog.close();
  save.game = game;
  if (game.settled && !game.debt) save.best = Math.max(save.best ?? 0, game.cash);
  try {
    localStorage.setItem(storageKey, JSON.stringify(save));
  } catch {
    byId("storage-error").hidden = false;
  }
  render();
}

function show(title, content) {
  const close = game.encounter || finished(game) ? "" : '<button class="close" aria-label="Close">×</button>';
  dialog.innerHTML = `<div class="heading"><h2 id="dialog-title">${title}</h2>${close}</div>
    <div class="content">${content}</div>`;
  if (!dialog.open) dialog.showModal();
}

function summary(label, value) {
  return `<div class="summary"><span>${label}</span><strong>${value}</strong></div>`;
}

function order(action, item) {
  const max = limit(game, action, item);
  const loan = item === undefined;
  const buying = action === "buy";
  const spends = buying || action === "repay";
  const price = game.prices[item] ?? 1;
  const slot = game.bag[item];
  const label = action[0].toUpperCase() + action.slice(1);
  let details;
  if (loan) {
    details = `<div class="tabs">
      <button data-action="repay" aria-pressed="${spends}">Repay</button>
      <button data-action="borrow" aria-pressed="${!spends}">Borrow</button>
    </div>
    ${summary("Cash", money(game.cash))}${summary("Debt", money(game.debt))}
    <p>Vic charges 5% each night. Your credit limit is ${money(credit)}.</p>`;
  } else {
    const { normal } = goods[item];
    details = `${summary("Street price", money(price))}${summary("Usual price", money(normal))}
      ${buying ? summary("Free space", game.capacity - total(game)) : summary("Average paid", money(slot.cost / slot.qty))}`;
  }
  const title = loan ? sprite("shark") + "Loan shark" :
    sprite(goods[item].name.toLowerCase()) + label + " " + goods[item].name;
  show(title, `${details}<form>
    <label for="quantity">${loan ? "Amount ($)" : "Quantity"} · Max ${max.toLocaleString("en-US")}</label>
    <div class="quantity">
      <button type="button" data-step="-1" aria-label="Decrease">−</button>
      <input id="quantity" type="number" inputmode="numeric" enterkeyhint="done" min="1" max="${max}" value="${max ? 1 : 0}" required>
      <button type="button" data-step="1" aria-label="Increase">+</button>
      <button type="button" id="max">Max</button>
    </div>
    <div id="preview"></div>
    <button class="primary" id="confirm"></button>
  </form>`);

  const form = dialog.querySelector("form");
  const input = byId("quantity");
  function preview() {
    const qty = input.valueAsNumber;
    const valid = input.validity.valid;
    const cost = valid ? qty * price : 0;
    const delta = spends ? -cost : cost;
    byId("preview").innerHTML = summary("Cash after", money(game.cash + delta)) +
      (loan ? summary("Debt after", money(game.debt + delta)) :
        !buying ? summary("Profit", money(cost - Math.round(qty * slot.cost / slot.qty) || 0)) : "");
    byId("confirm").disabled = !valid;
    byId("confirm").textContent = max ? `${label} · ${money(cost)}` :
      !spends ? "Credit limit reached" : game.debt ? "No cash available" : "Debt paid";
  }
  form.oninput = preview;
  form.onclick = event => {
    const button = event.target.closest("button[type=button]");
    if (!button) return;
    input.value = button.id === "max" ? max :
      Math.min(max, Math.max(1, (input.valueAsNumber || 0) + Number(button.dataset.step)));
    preview();
  };
  form.onsubmit = event => {
    event.preventDefault();
    transact(game, action, input.valueAsNumber, item);
    update();
  };
  preview();
  if (!max) {
    for (const control of form.elements) control.disabled = true;
  } else if (matchMedia("(pointer: coarse)").matches) {
    input.onfocus = () => requestAnimationFrame(() => {
      if (document.activeElement === input) input.select();
    });
  } else {
    input.focus();
    input.select();
  }
}

function showEncounter() {
  const deal = offer(game);
  show(sprite("train") + deal.title, `
    <p>${deal.text}</p>
    ${summary("Cash", money(game.cash))}${summary("Health", game.health + " / 5")}
    <button class="primary" id="accept" ${deal.price > game.cash ? "disabled" : ""}>${deal.label}</button>
    <button class="secondary" id="decline">${deal.alternative}</button>
  `);
}

function confirmSettlement() {
  show("Last call", `
    <p>Sell everything at tonight’s prices and give Vic what you owe?</p>
    ${summary("Cash", money(game.cash))}${summary("Stash", money(inventory(game)))}
    ${summary("Debt", money(game.debt))}${summary("Net worth", money(game.cash + inventory(game) - game.debt))}
    <button class="primary" id="finish">End run</button>
  `);
}

function showResult() {
  const won = game.settled && !game.debt;
  const outcome = !game.health ? "You ran out of hearts. Vic took the club while you were laid up." :
    won ? "Vic’s been paid. The doors swing open and your name is back on the marquee." :
      "You came up short. Vic changed the locks before sunrise.";
  show(won ? "The club is yours!" : "Game over", `
    <p>${outcome}</p>
    ${summary("Nights", game.night)}${summary("Cash", money(game.cash))}
    ${game.debt ? summary("Unpaid debt", money(game.debt)) : ""}
    ${save.best === null ? "" : summary("Best winning score", money(save.best))}
    <button class="primary" id="new">Play again</button>
  `);
}

function showHelp() {
  show("How to play", `
    <p>New York, 1984. You put your club up as collateral for a loan from Vic. You have 30 nights to get it back.</p>
    <h3>Buy low, sell high</h3>
    <p>Trade as much as you want each night. <span class="trend below"></span> marks prices below average, <span class="trend above"></span> above. Tap Buy or Sell to see the usual price and choose a quantity.</p>
    <h3>Ride the subway</h3>
    <p>Pick a destination to advance one night. Prices change with every ride. Check Street Wire for guaranteed offers on your next stop.</p>
    <h3>Pay off Vic</h3>
    <p>Use Loan Shark to repay or borrow. Vic adds 5% per ride and rounds up to the next dollar. Lose all five hearts in encounters and it’s over.</p>
    <h3>Last call</h3>
    <p>On night 30, settle up to sell your stash and pay Vic automatically. Clear the debt to win. Your leftover cash is your score.</p>
    <p class="muted">1–6 to buy · Shift + 1–6 to sell · M for max · Esc to close</p>
    <button class="primary close">Got it</button>
  `);
}

function history() {
  show(sprite("radio") + "Street log", '<ol id="log"></ol>');
  for (const { night, text } of game.log) {
    const row = document.createElement("li");
    const badge = document.createElement("span");
    badge.textContent = pad(night);
    row.append(badge, text);
    byId("log").append(row);
  }
}

function chooseStation(event) {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "settle") return confirmSettlement();
  travel(game, Number(button.dataset.station));
  update();
  document.querySelector(".stats").scrollIntoView({ block: "nearest" });
}

byId("goods").onclick = event => {
  const button = event.target.closest("button");
  if (button) order(button.dataset.action, Number(button.dataset.item));
};
byId("stations").onclick = chooseStation;
byId("ride").onclick = () => {
  if (game.night === nights) return confirmSettlement();
  show(sprite("train") + "Subway · +1 night", `
    <p class="travel-tip"></p>
    <div class="routes">${stationButtons()}</div>
  `);
  dialog.querySelector(".travel-tip").textContent = byId("tip").textContent;
  dialog.querySelector(".routes").onclick = chooseStation;
};
byId("loan").onclick = () => order(game.debt ? "repay" : "borrow");
byId("help").onclick = showHelp;
byId("history").onclick = history;
byId("restart").onclick = () => show("New game?", `
  <p>Starting over will erase this run. Your best score will stay.</p>
  <button class="primary" id="new">Start new game</button>
  <button class="secondary close">Keep playing</button>
`);

dialog.oncancel = event => {
  if (game.encounter || finished(game)) event.preventDefault();
};
dialog.onclick = event => {
  if (event.target === dialog && !game.encounter && !finished(game)) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }
  const button = event.target.closest("button");
  if (!button) return;
  if (button.classList.contains("close")) return dialog.close();
  if (button.dataset.action) return order(button.dataset.action);
  switch (button.id) {
    case "new": game = newRun(); break;
    case "finish": settle(game); break;
    case "accept": resolve(game, true); break;
    case "decline": resolve(game, false); break;
    default: return;
  }
  update();
};

document.addEventListener("keydown", event => {
  if (event.metaKey || event.altKey || event.ctrlKey || event.repeat) return;
  if (dialog.open) {
    if (event.key.toLowerCase() === "m") byId("max")?.click();
    return;
  }
  if (event.key === "?") showHelp();
  if (/^Digit[1-6]$/.test(event.code)) {
    const item = Number(event.code[5]) - 1;
    const action = event.shiftKey ? "sell" : "buy";
    if (limit(game, action, item)) {
      event.preventDefault();
      order(action, item);
    }
  }
});

render();
