import 'fake-indexeddb/auto';

// jsdom has no 2D canvas implementation; export helpers fall back gracefully
// when getContext returns null. Stub it so tests stay quiet and deterministic.
Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
  value: () => null,
  writable: true,
  configurable: true,
});
