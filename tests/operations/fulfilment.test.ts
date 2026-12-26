import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateDispatchReadiness,
  FULFILMENT_STATES,
  getNextAllowedStates,
  validateFulfilmentTransition,
} from "../../lib/operations/fulfilment.ts";

test("All 8 canonical fulfilment states enforce strict valid transitions", () => {
  assert.equal(FULFILMENT_STATES.length, 8);
  assert.equal(validateFulfilmentTransition("CONFIRMED", "RESERVED").allowed, true);
  assert.equal(validateFulfilmentTransition("RESERVED", "PICKING").allowed, true);
  assert.equal(validateFulfilmentTransition("PICKING", "READY_FOR_LOADING").allowed, true);
  assert.equal(validateFulfilmentTransition("READY_FOR_LOADING", "LOADED").allowed, true);
  assert.equal(validateFulfilmentTransition("LOADED", "DISPATCHED").allowed, true);
  assert.equal(validateFulfilmentTransition("DISPATCHED", "DELIVERED").allowed, true);

  // Blocked jumps & terminal states
  assert.equal(validateFulfilmentTransition("CONFIRMED", "DISPATCHED").allowed, false);
  assert.equal(validateFulfilmentTransition("DISPATCHED", "CANCELLED").allowed, false);
  assert.equal(validateFulfilmentTransition("DELIVERED", "CONFIRMED").allowed, false);
  assert.equal(validateFulfilmentTransition("CANCELLED", "RESERVED").allowed, false);
  assert.equal(getNextAllowedStates("DELIVERED").length, 0);
});

test("Blocks dispatching unreserved stock or quantities exceeding reservation", () => {
  assert.equal(evaluateDispatchReadiness([]).ready, false);

  const unreserved = evaluateDispatchReadiness([
    { orderedQty: 100, reservedQty: 0, dispatchedQty: 100 },
  ]);
  assert.equal(unreserved.ready, false);
  assert.ok(unreserved.blockers.some((b) => /unreserved/i.test(b)));

  const overDispatch = evaluateDispatchReadiness([
    { orderedQty: 100, reservedQty: 50, dispatchedQty: 60 },
  ]);
  assert.equal(overDispatch.ready, false);
  assert.ok(overDispatch.blockers.some((b) => /exceeds reserved/i.test(b)));
});

test("Calculates partial fulfilment accurately for split warehouse dispatches", () => {
  const partial = evaluateDispatchReadiness([
    { orderedQty: 100, reservedQty: 60, dispatchedQty: 60 },
    { orderedQty: 50, reservedQty: 50, dispatchedQty: 0 },
  ]);
  assert.equal(partial.ready, true);
  assert.equal(partial.isPartial, true);
  assert.equal(partial.fulfilmentPercent, 40);
});
