// Coordinates are viewport CSS pixels, independent of device pixel ratio.
// Keep the line fixed from pointerdown, even while the hovered card is lifting.
export type Origin = { x: number; y: number; line: number }

export function cardOrigin(x: number, y: number, handTop: number, cardHeight: number): Origin {
  const minTravel = Math.max(24, Math.min(52, cardHeight * .23))
  return { x, y, line: Math.min(handTop, y - minTravel) }
}

export function cardMotion(origin: Origin, x: number, y: number, moved: boolean) {
  const dx = x - origin.x, dy = y - origin.y
  const dragging = moved || Math.hypot(dx, dy) > 9
  return { dx, dy, dragging, ready: dragging && y <= origin.line }
}
