import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bearingChange,
  canProjectCoast,
  mapProjection,
  overviewCamera,
  parseMapCamera,
} from "../src/features/map/map-camera";
import { persistentTab, restoreTab } from "../src/lib/startup/last-tab";

const phone = { width: 411, height: 825 };
const inset = { top: 114, bottom: 32, left: 32, right: 32 };

test("the initial Palawan camera can project the coast on standard and narrow screens", () => {
  for (const view of [phone, { width: 320, height: 635 }]) {
    const camera = overviewCamera(view);
    assert.ok(canProjectCoast(camera, view));
    const project = mapProjection(camera, view);
    assert.deepEqual(project(...camera.center), [
      view.width / 2,
      view.height / 2,
    ]);
    const elNido = project(119.453714279, 11.180920243);
    const puertoSouth = project(118.598878, 9.6139);
    assert.ok(elNido[0] > puertoSouth[0] && elNido[1] < puertoSouth[1]);
  }
});

test("the opening view matches the seven Palawan pins at 944 by 2048 before and after loading", () => {
  const pins: [number, number, number, number][] = [
    [119.9361, 12.1332, 720, 295],
    [120.206, 11.9988, 805, 318],
    [119.453714279, 11.180920243, 637, 591],
    [118.938119, 10.096134, 550, 938],
    [118.703272, 9.928504, 491, 1003],
    [118.598878, 9.6139, 478, 1103],
    [117.0635, 7.9866, 107, 1695],
  ];
  const view = { width: 420, height: 910 };
  const areas = pins.map(([lng, lat]) => ({
    coords: [lng, lat] as [number, number],
  }));
  for (const catalog of [undefined, [], areas, areas.slice(2, 6)]) {
    const project = mapProjection(overviewCamera(view, catalog), view);
    for (const [lng, lat, refX, refY] of pins) {
      const [x, y] = project(lng, lat);
      assert.ok(
        Math.abs(x - (refX * view.width) / 944) < 7 &&
          Math.abs(y - (refY * view.height) / 2048) < 10,
        JSON.stringify({ x, y, refX, refY }),
      );
    }
  }
});

test("a restored bearing rotates the coastline about the same padded camera center", () => {
  const camera = {
    center: [119, 10] as [number, number],
    zoom: 8,
    pitch: 0,
    bearing: 90,
  };
  const project = mapProjection(camera, phone, inset);
  const center = project(...camera.center);
  const north = project(119, 10.1);
  assert.ok(north[0] < center[0]);
  assert.ok(Math.abs(north[1] - center[1]) < 0.001);
  assert.deepEqual(parseMapCamera(JSON.stringify(camera)), camera);
});

test("a north crossing counts only the degrees actually rotated", () => {
  assert.equal(bearingChange(359, 1), 2);
  assert.equal(bearingChange(1, 359), 2);
  assert.equal(bearingChange(-8, 10), 18);
});

test("invalid settings and more detailed, tilted, or distant views use a safe fallback", () => {
  const camera = overviewCamera(phone);
  assert.equal(
    parseMapCamera('{"center":[null,10],"pitch":0,"bearing":0,"zoom":7}'),
    null,
  );
  assert.equal(parseMapCamera("bad-json"), null);
  assert.equal(canProjectCoast({ ...camera, pitch: 24 }, phone), false);
  assert.equal(canProjectCoast({ ...camera, zoom: 15 }, phone), false);
  assert.equal(canProjectCoast({ ...camera, center: [5, 15] }, phone), false);
});

test("cold tab restoration is allowlisted and defers to an explicit route", () => {
  assert.equal(restoreTab("/", false, "/profile"), "/profile");
  assert.equal(restoreTab("/", false, "/"), undefined);
  assert.equal(restoreTab("/", true, "/profile"), undefined);
  assert.equal(restoreTab("/place/a", false, "/profile"), undefined);
  assert.equal(restoreTab("/", false, "/profile?auth=private"), undefined);
  assert.equal(persistentTab("/trip/a"), undefined);
});
