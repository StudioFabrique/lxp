export type ChatbotRect = { left: number; top: number; width: number; height: number };
export type ChatbotPoint = { left: number; top: number };

/** Choose a viewport location with clearance from visible controls and headings. */
export function chooseChatbotPlacement(
  viewport: { width: number; height: number },
  size: { width: number; height: number },
  obstacles: ChatbotRect[],
  random: number,
  area: ChatbotRect = { left: 0, top: 0, ...viewport },
  preferred?: ChatbotPoint,
  previous?: ChatbotPoint | null,
  /** Position actuelle à quitter le moins possible : l'emplacement libre le plus proche l'emporte. */
  near?: ChatbotPoint | null,
): ChatbotPoint | null {
  const margin = 20;
  const clearance = 16;
  const horizontalSpace = area.width - size.width - margin * 2;
  // Une zone à peine plus haute que le dialogue convient encore : seule la marge disparaît.
  const verticalSpace = Math.max(area.height - size.height - margin * 2, 0);
  if (horizontalSpace < 0 || area.height < size.height) return null;
  const candidates: ChatbotPoint[] = [];
  const nearest = (points: ChatbotPoint[], target: ChatbotPoint): ChatbotPoint | null =>
    [...points].sort((a, b) =>
      Math.hypot(a.left - target.left, a.top - target.top) -
      Math.hypot(b.left - target.left, b.top - target.top))[0] ?? null;
  const left = area.left + (area.width - size.width) / 2;
  const blocking = obstacles
    .filter(rect => left < rect.left + rect.width + clearance && left + size.width + clearance > rect.left)
    .map(rect => ({ top: rect.top - clearance, bottom: rect.top + rect.height + clearance }))
    .sort((a, b) => a.top - b.top);
  // Obstacles in the way: centre the dialogue in the largest empty band between them.
  if (blocking.length) {
    const gaps: { top: number; height: number }[] = [];
    let cursor = area.top;
    const end = area.top + area.height;
    for (const { top, bottom } of blocking) {
      // Un obstacle sous la zone ne doit pas ouvrir un espace qui en déborde.
      const gapEnd = Math.min(top, end);
      if (gapEnd - cursor >= size.height) gaps.push({ top: cursor, height: gapEnd - cursor });
      cursor = Math.max(cursor, bottom);
    }
    if (end - cursor >= size.height) gaps.push({ top: cursor, height: end - cursor });
    const centred = gaps
      .sort((a, b) => b.height - a.height)
      .map(gap => ({ left, top: gap.top + (gap.height - size.height) / 2 }));
    if (near) return nearest(centred, near);
    const moved = previous ? centred.filter(point => Math.hypot(point.left - previous.left, point.top - previous.top) > 24) : centred;
    return moved[0] ?? centred[0] ?? null;
  }
  const anchors = [0, 0.25, 0.5, 0.75, 1].map(y => ({ left, top: area.top + margin + y * verticalSpace }));
  if (preferred) anchors.push({ left, top: preferred.top });
  // Just below each obstacle, so a gap smaller than the fixed steps is still found.
  for (const rect of obstacles) anchors.push({ left, top: rect.top + rect.height + clearance });
  for (const point of anchors) {
      if (point.top < area.top || point.top + size.height > area.top + area.height) continue;
      const overlaps = obstacles.some(rect =>
        point.left < rect.left + rect.width + clearance &&
        point.left + size.width + clearance > rect.left &&
        point.top < rect.top + rect.height + clearance &&
        point.top + size.height + clearance > rect.top,
      );
      if (!overlaps) candidates.push(point);
  }
  if (near) return nearest(candidates, near);
  const different = previous ? candidates.filter(point => Math.hypot(point.left - previous.left, point.top - previous.top) > 24) : candidates;
  const available = different.length ? different : candidates;
  return available[Math.min(available.length - 1, Math.floor(random * available.length))] ?? null;
}
