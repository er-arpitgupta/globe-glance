import { test } from "node:test";
import assert from "node:assert/strict";
import { clampPage, getPageItems } from "./pagination.js";

test("shows every page when they fit", () => {
  assert.deepEqual(getPageItems(1, 1), [1]);
  assert.deepEqual(getPageItems(3, 7), [1, 2, 3, 4, 5, 6, 7]);
});

test("collapses distant pages into ellipses with a constant slot count", () => {
  assert.deepEqual(getPageItems(1, 13), [1, 2, 3, 4, 5, "end-ellipsis", 13]);
  assert.deepEqual(getPageItems(4, 13), [1, 2, 3, 4, 5, "end-ellipsis", 13]);
  assert.deepEqual(getPageItems(5, 40), [1, "start-ellipsis", 4, 5, 6, "end-ellipsis", 40]);
  assert.deepEqual(getPageItems(10, 13), [1, "start-ellipsis", 9, 10, 11, 12, 13]);
  assert.deepEqual(getPageItems(13, 13), [1, "start-ellipsis", 9, 10, 11, 12, 13]);
  for (let page = 1; page <= 40; page++) assert.equal(getPageItems(page, 40).length, 7);
});

test("compact mode (no siblings) for small screens", () => {
  assert.deepEqual(getPageItems(1, 13, 0), [1, 2, 3, "end-ellipsis", 13]);
  assert.deepEqual(getPageItems(7, 13, 0), [1, "start-ellipsis", 7, "end-ellipsis", 13]);
  assert.deepEqual(getPageItems(13, 13, 0), [1, "start-ellipsis", 11, 12, 13]);
});

test("clampPage handles invalid and out-of-range input", () => {
  assert.equal(clampPage("abc", 13), 1);
  assert.equal(clampPage("0", 13), 1);
  assert.equal(clampPage("99", 13), 13);
  assert.equal(clampPage("4", 13), 4);
  assert.equal(clampPage("3", 0), 1);
});
