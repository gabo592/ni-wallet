// @vitest-environment node
import { describe, beforeEach, expect, it, vi } from "vitest";

let listeners;
let cache;
let storage;
let worker;

beforeEach(async () => {
  vi.resetModules();
  listeners = new Map();
  cache = { add: vi.fn().mockResolvedValue(undefined) };
  storage = {
    open: vi.fn().mockResolvedValue(cache),
    keys: vi
      .fn()
      .mockResolvedValue([
        "ni-wallet-offline-v0",
        "ni-wallet-offline-v1",
        "other-app",
      ]),
    delete: vi.fn().mockResolvedValue(true),
    match: vi.fn(),
  };
  worker = {
    addEventListener: (name, listener) => listeners.set(name, listener),
    clients: { claim: vi.fn().mockResolvedValue(undefined) },
    location: { origin: "https://wallet.example" },
  };
  vi.stubGlobal("self", worker);
  vi.stubGlobal("caches", storage);
  await import("../sw.js");
});

describe("Service worker", () => {
  it("precaches only the offline page", async () => {
    const waitUntil = vi.fn();
    listeners.get("install")({ waitUntil });
    await waitUntil.mock.calls[0][0];
    expect(storage.open).toHaveBeenCalledWith("ni-wallet-offline-v1");
    expect(cache.add).toHaveBeenCalledExactlyOnceWith("/offline.html");
  });

  it("deletes only older versions of its own cache", async () => {
    const waitUntil = vi.fn();
    listeners.get("activate")({ waitUntil });
    await waitUntil.mock.calls[0][0];
    expect(storage.delete).toHaveBeenCalledExactlyOnceWith(
      "ni-wallet-offline-v0",
    );
    expect(worker.clients.claim).toHaveBeenCalledOnce();
  });

  it.each([
    {
      mode: "cors",
      method: "GET",
      url: "https://wallet.example/api/transactions",
    },
    {
      mode: "navigate",
      method: "POST",
      url: "https://wallet.example/dashboard",
    },
    { mode: "navigate", method: "GET", url: "https://other.example/" },
  ])("does not intercept APIs, mutations, or other origins: %j", (request) => {
    const respondWith = vi.fn();
    listeners.get("fetch")({ request, respondWith });
    expect(respondWith).not.toHaveBeenCalled();
  });

  it("uses the network without caching private responses", async () => {
    const response = new Response("private data");
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetch);
    const respondWith = vi.fn();
    const request = {
      mode: "navigate",
      method: "GET",
      url: "https://wallet.example/dashboard",
    };
    listeners.get("fetch")({ request, respondWith });
    expect(await respondWith.mock.calls[0][0]).toBe(response);
    expect(fetch).toHaveBeenCalledWith(request);
    expect(storage.open).not.toHaveBeenCalled();
  });

  it.each([true, false])(
    "handles network failure with fallback availability: %s",
    async (available) => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
      const offline = new Response("offline screen");
      storage.match.mockResolvedValue(available ? offline : undefined);
      const respondWith = vi.fn();
      listeners.get("fetch")({
        request: {
          mode: "navigate",
          method: "GET",
          url: "https://wallet.example/dashboard",
        },
        respondWith,
      });
      const result = await respondWith.mock.calls[0][0];
      expect(storage.match).toHaveBeenCalledWith("/offline.html");
      if (available) expect(result).toBe(offline);
      else expect(result.type).toBe("error");
    },
  );
});
