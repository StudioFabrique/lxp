import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

const player = readFileSync(resolve("../brag-output/login-embed/player.js"), "utf8");
const styles = readFileSync(resolve("../brag-output/login-embed/player.css"), "utf8");

describe("embedded presentation initialization", () => {
  afterEach(() => document.body.replaceChildren());

  it.each([[1698, 828], [1000, 760], [390, 844], [1920, 1080]])(
    "keeps the final virtual assistant fully inside the film at %s × %s",
    (width, height) => {
      const root = document.createElement("div");
      root.id = "root";
      document.body.append(root);
      const dezoom = vi.fn<(spot: { x: number; y: number; size: number }) => void>();
      let onMessage: ((event: { source: object; data: object }) => void) | undefined;
      const parent = { postMessage: vi.fn() };
      runInNewContext(`
        const sequences = [[{ id: 'dashboards', start: 85.5, duration: 13 }]];
        const opening = { id: 'identity', start: 0, duration: 3 };
        ${player}
      `, {
        window: {
          __timelines: { main: { totalTime: vi.fn() } },
          __dezoomChatbot: dezoom,
          addEventListener: (type: string, listener: typeof onMessage) => {
            if (type === "message") onMessage = listener;
          },
        },
        document, parent, URLSearchParams, location: { search: "?role=team" },
        innerWidth: width, innerHeight: height, getComputedStyle,
        CSS: { supports: () => true },
        requestAnimationFrame: vi.fn(), cancelAnimationFrame: vi.fn(),
      });
      onMessage?.({ source: parent, data: {
        channel: "andria-auth-presentation", action: "content",
        chatbot: { centerX: width - 56, centerY: height - 56, size: 64 },
      } });
      expect(dezoom).toHaveBeenCalledOnce();
      const spot = dezoom.mock.calls[0][0];
      const scale = Math.min(width / 1920, height / 1080);
      const margin = 16 / scale;
      expect(spot.size * scale).toBeCloseTo(64);
      expect(spot.x - spot.size / 2).toBeGreaterThanOrEqual(margin);
      expect(spot.y - spot.size / 2).toBeGreaterThanOrEqual(margin);
      expect(spot.x + spot.size / 2).toBeLessThanOrEqual(1920 - margin);
      expect(spot.y + spot.size / 2).toBeLessThanOrEqual(1080 - margin);
      if (width === 1920 && height === 1080) {
        expect(spot).toEqual({ x: width - 56, y: height - 56, size: 64 });
      }
    },
  );

  it("resumes the animation when the tab becomes visible again", () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.append(root);
    let onVisibility: (() => void) | undefined;
    let onMessage: ((event: { source: object; data: object }) => void) | undefined;
    const parent = { postMessage: vi.fn() };
    const page = {
      hidden: false,
      documentElement: document.documentElement,
      getElementById: (id: string) => document.getElementById(id),
      querySelector: (selector: string) => document.querySelector(selector),
      querySelectorAll: (selector: string) => document.querySelectorAll(selector),
      addEventListener: (type: string, listener: () => void) => { if (type === "visibilitychange") onVisibility = listener; },
    };
    const requestFrame = vi.fn();
    runInNewContext(`
      const sequences = [];
      const opening = { id: 'identity', start: 0, duration: 3 };
      ${player}
    `, {
      window: {
        __timelines: { main: { totalTime: vi.fn() } },
        addEventListener: (type: string, listener: typeof onMessage) => { if (type === "message") onMessage = listener; },
      },
      document: page, parent, URLSearchParams, location: { search: "?mode=logo" },
      innerWidth: 900, innerHeight: 280, getComputedStyle,
      CSS: { supports: () => true },
      requestAnimationFrame: requestFrame, cancelAnimationFrame: vi.fn(),
    });
    onMessage?.({ source: parent, data: { channel: "andria-auth-presentation", action: "initialize", autoplay: true } });
    expect(requestFrame).toHaveBeenCalledTimes(1);

    page.hidden = true;
    onVisibility?.();
    expect(requestFrame).toHaveBeenCalledTimes(1);

    page.hidden = false;
    onVisibility?.();
    expect(requestFrame).toHaveBeenCalledTimes(2);
  });

  it.each([true, false])("fits the preview and fullscreen without losing its center (zoom: %s)", (supportsZoom) => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.append(root);
    let resize: (() => void) | undefined;
    const viewport = {
      innerWidth: 586, innerHeight: 304,
      window: {
        __timelines: { main: { totalTime: vi.fn() } },
        addEventListener: (type: string, listener: () => void) => { if (type === "resize") resize = listener; },
      },
      document, parent: { postMessage: vi.fn() }, URLSearchParams,
      location: { search: "?quality=0" }, getComputedStyle,
      CSS: { supports: (property: string) => property !== "zoom" || supportsZoom },
      requestAnimationFrame: vi.fn(), cancelAnimationFrame: vi.fn(),
    };
    runInNewContext(`
      const sequences = [[{ id: 'emails', start: 144.5, duration: 18 }], [{ id: 'dashboards', start: 80.5, duration: 13 }]];
      const opening = { id: 'identity', start: 0, duration: 3 };
      ${player}
    `, viewport);
    const assertCentered = () => {
      const scale = Math.min(viewport.innerWidth / 1920, viewport.innerHeight / 1080);
      expect(root.style.transform).toBe(supportsZoom ? "none" : `scale(${scale})`);
      expect(root.style.zoom).toBe(supportsZoom ? String(scale) : "1");
      const positionScale = supportsZoom ? scale : 1;
      expect(parseFloat(root.style.left) * positionScale + 1920 * scale / 2).toBeCloseTo(viewport.innerWidth / 2);
      expect(parseFloat(root.style.top) * positionScale + 1080 * scale / 2).toBeCloseTo(viewport.innerHeight / 2);
    };
    assertCentered();
    viewport.innerWidth = 1546;
    viewport.innerHeight = 871;
    resize?.();
    assertCentered();
    viewport.innerWidth = 586;
    viewport.innerHeight = 304;
    resize?.();
    assertCentered();
  });

  it.each([[true, false, false], [false, false, false], [true, true, false], [false, true, false], [true, false, true], [false, false, true]])("hides the provisional scene until initialization (autoplay: %s, logo: %s, assistant virtuel: %s)", (autoplay, logoOnly, chatbotOnly) => {
    const stylesheet = document.createElement("style");
    stylesheet.textContent = styles;
    const root = document.createElement("div");
    root.id = "root";
    for (const id of ["identity", "emails", "dashboards"]) {
      const scene = document.createElement("section");
      scene.id = id;
      scene.className = "scene";
      root.append(scene);
    }
    document.body.append(stylesheet, root);
    let onMessage: ((event: { source: object; data: object }) => void) | undefined;
    const parent = { postMessage: vi.fn() };
    const paints: { time: number; visibility: string; color: string }[] = [];
    const timeline = {
      totalTime: (time: number) => paints.push({
        time,
        visibility: getComputedStyle(root).visibility,
        color: root.style.getPropertyValue("--embed-logo-color"),
      }),
    };
    runInNewContext(`
      const sequences = [[{ id: 'emails', start: 144.5, duration: 18 }], [{ id: 'dashboards', start: 80.5, duration: 13 }]];
      const opening = { id: 'identity', start: 0, duration: 3 };
      ${player}
    `, {
      window: {
        __timelines: { main: timeline },
        addEventListener: (type: string, listener: typeof onMessage) => {
          if (type === "message") onMessage = listener;
        },
      },
      document, parent, URLSearchParams, location: { search: logoOnly ? "?mode=logo" : chatbotOnly ? "?mode=chatbot" : "?quality=0" },
      innerWidth: 1920, innerHeight: 1080, getComputedStyle,
      CSS: { supports: () => true },
      requestAnimationFrame: vi.fn(), cancelAnimationFrame: vi.fn(),
    });
    expect(getComputedStyle(root).visibility).toBe("hidden");
    expect(parent.postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ state: "ready" }), "*");
    onMessage?.({ source: parent, data: {
      channel: "andria-auth-presentation", action: "initialize",
      color: "rgb(200, 80, 40)", autoplay,
    } });
    expect(paints[paints.length - 1]).toEqual({
      time: logoOnly ? (autoplay ? 0.08 : 2.1) : chatbotOnly ? (autoplay ? 91.1 : 93.499) : (autoplay ? 144.5 : 162.499),
      visibility: "hidden",
      color: "rgb(200, 80, 40)",
    });
    expect(getComputedStyle(root).visibility).toBe("visible");
    expect(root.querySelector<HTMLElement>(logoOnly ? "#identity" : chatbotOnly ? "#dashboards" : "#emails")?.style.display).toBe("block");
  });
});
