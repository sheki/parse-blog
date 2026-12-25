import { expect, test } from "bun:test";
import {
  credit, finished, interest, inventory, limit, newRun, nights, resolve,
  settle, total, transact, travel,
} from "../public/night-run/game.js";

test("opening tip yields the quoted price and a single night of interest", () => {
  const game = newRun();
  const { item, station, price } = game.tip;
  const qty = limit(game, "buy", item);
  transact(game, "buy", qty, item);
  expect(game.cash).toBe(24);
  travel(game, game.station);
  expect(game.night).toBe(1);
  travel(game, station);
  expect(game.night).toBe(2);
  expect(game.debt).toBe(5250);
  expect(game.prices[item]).toBe(price);
  expect(game.tip).toBeNull();
  transact(game, "sell", qty, item);
  expect(game.cash).toBe(4204);
  expect(total(game)).toBe(0);
});

test("orders respect available cash, shared capacity and quantity owned", () => {
  const game = newRun();
  for (const qty of [-1, 0, 1.5, NaN, Infinity, 39]) transact(game, "buy", qty, 0);
  expect(game.cash).toBe(2000);
  transact(game, "borrow", 5000);
  transact(game, "buy", 10, 1);
  expect(limit(game, "buy", 0)).toBe(30);
  transact(game, "buy", 31, 0);
  transact(game, "sell", 11, 1);
  expect(total(game)).toBe(10);
  expect(game.cash + inventory(game)).toBe(7000);
});

test("partial sales retain the average cost across markets", () => {
  const game = newRun();
  transact(game, "buy", 4, 0);
  travel(game, 1);
  transact(game, "buy", 4, 0);
  transact(game, "sell", 3, 0);
  expect(game.bag[0]).toEqual({ qty: 5, cost: 405 });
  transact(game, "sell", 5, 0);
  expect(game.bag[0]).toEqual({ qty: 0, cost: 0 });
});

test("credit and repayments are capped and interest rounds up", () => {
  const game = newRun();
  transact(game, "borrow", 5000);
  expect(game.debt).toBe(credit);
  expect(limit(game, "borrow")).toBe(0);
  transact(game, "repay", 7001);
  expect(game.cash).toBe(7000);
  transact(game, "repay", 6999);
  expect(interest(game)).toBe(151);
  expect(limit(game, "repay")).toBe(1);
});

test("a patrol blocks trade and travel until the player chooses", () => {
  const game = newRun();
  transact(game, "buy", 8, 0);
  travel(game, 1);
  travel(game, 2, () => 0);
  expect(game.encounter).toBe("patrol");
  transact(game, "sell", 8, 0);
  travel(game, 0);
  expect(game.night).toBe(3);
  resolve(game, true);
  expect(game.bag[0]).toEqual({ qty: 5, cost: 260 });
  expect(game.health).toBe(5);
  expect(game.encounter).toBeNull();
});

test("clinic and bag offers charge once and grant their upgrades", () => {
  const game = newRun();
  travel(game, 1);
  travel(game, 2, () => 0.1);
  resolve(game, false);
  expect(game.health).toBe(4);
  travel(game, 1, () => 0.3);
  resolve(game, true);
  expect(game.health).toBe(5);
  travel(game, 2, () => 0.45);
  resolve(game, true);
  resolve(game, true);
  expect(game.cash).toBe(100);
  expect(game.capacity).toBe(50);
});

test("losing the last heart ends the run", () => {
  const game = newRun();
  travel(game, 1);
  for (let i = 0; i < 5; i++) {
    travel(game, i % 2, () => 0.2);
    resolve(game, false);
  }
  expect(game.health).toBe(0);
  expect(finished(game)).toBe(true);
  travel(game, 1);
  expect(game.night).toBe(7);
});

test("the last night liquidates the stash and settles the loan exactly once", () => {
  for (const cash of [200, 10000]) {
    const game = newRun();
    settle(game);
    expect(finished(game)).toBe(false);
    game.night = nights;
    game.cash = cash;
    transact(game, "buy", 3, 0);
    travel(game, 1);
    expect(game.night).toBe(nights);
    settle(game);
    settle(game);
    expect(finished(game)).toBe(true);
    expect(game.cash - game.debt).toBe(cash - 5000);
    expect(total(game)).toBe(0);
  }
});
