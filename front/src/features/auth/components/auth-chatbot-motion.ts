/** Ease in and out so the virtual assistant accelerates, glides, then settles instead of moving at a constant speed. */
export const chatbotMoveEase = [0.65, 0, 0.35, 1] as const;
export const chatbotMoveEasing = `cubic-bezier(${chatbotMoveEase.join(", ")})`;
export const chatbotMoveDurationMs = 900;

/** Fade and scale in for a virtual assistant with no previous location: a strong ease-out starts fast and settles gently, suited to an element this size. */
export const chatbotAppearEasing = "cubic-bezier(0.23, 1, 0.32, 1)";
export const chatbotAppearDurationMs = 320;
export const chatbotAppearScale = 0.92;

/** Après un redimensionnement : attendre que la fenêtre se stabilise, puis rejoindre la nouvelle place d'un court glissement. */
export const chatbotResizeSettleMs = 150;
export const chatbotResizeDurationMs = 250;
