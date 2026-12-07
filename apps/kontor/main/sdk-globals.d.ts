// The Electrobun SDK's native bridge also runs in a worker and uses its global `self`
// (`.hutch/devkit/api/sdks/main/proc/native.ts`). Bun types have no `self`, and the WebWorker lib
// conflicts with them; only the members the SDK uses are declared here. `never`: accepts the SDK's
// listener of any event type and needs no mutable event type (prefer-readonly-parameter-types).

declare var self: {
  addEventListener: (type: 'message', listener: (event: never) => void) => void;
  postMessage: (message: unknown) => void;
};
