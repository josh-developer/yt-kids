import { useEffect, useRef, type RefObject } from "react";
import type { Direction } from "./types";

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

/** Shorter than this, a touch is a tap, not a swipe. */
const MIN_SWIPE_PX = 24;

/**
 * Arrow keys / WASD anywhere on the page, and swipes on `target`.
 *
 * Swipes are read from pointer events, so mouse drags work too. The target
 * should carry `touch-action: none` so the browser does not scroll instead.
 */
export function useDirectionInput(
  target: RefObject<HTMLElement | null>,
  onDirection: (direction: Direction) => void,
) {
  const handlerRef = useRef(onDirection);

  useEffect(() => {
    handlerRef.current = onDirection;
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      const direction = KEY_DIRECTIONS[event.key];
      if (direction) {
        event.preventDefault();
        handlerRef.current(direction);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const element = target.current;
    if (!element) {
      return;
    }

    let start: { x: number; y: number; pointerId: number } | null = null;

    function handleDown(event: PointerEvent) {
      if (!event.isPrimary) {
        return;
      }

      start = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    }

    function handleUp(event: PointerEvent) {
      if (!start || event.pointerId !== start.pointerId) {
        return;
      }

      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;

      if (Math.max(Math.abs(dx), Math.abs(dy)) < MIN_SWIPE_PX) {
        return;
      }

      if (Math.abs(dx) > Math.abs(dy)) {
        handlerRef.current(dx > 0 ? "right" : "left");
      } else {
        handlerRef.current(dy > 0 ? "down" : "up");
      }
    }

    function handleCancel() {
      start = null;
    }

    element.addEventListener("pointerdown", handleDown);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    return () => {
      element.removeEventListener("pointerdown", handleDown);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
    };
  }, [target]);
}
