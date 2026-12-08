import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";

import PublishRequiredMessage from "./PublishRequiredMessage";

describe("PublishRequiredMessage", () => {
  it("propose de publier depuis le message", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const onPublish = vi.fn();

    await act(async () => root.render(<PublishRequiredMessage onPublish={onPublish} />));
    const button = container.querySelector("button");
    expect(button?.textContent).toBe("Publier");
    await act(async () => button?.click());

    expect(onPublish).toHaveBeenCalledOnce();
    await act(async () => root.unmount());
    container.remove();
  });
});
