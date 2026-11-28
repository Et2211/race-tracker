import { pointAt, slice, type Outline, type Point } from "./geometry";

export const MAP_WIDTH = 600;
export const MAP_HEIGHT = 410;
const PADDING = 46;

export type MapTransform = { cos: number; sin: number; scale: number; minX: number; maxY: number; offsetX: number; offsetY: number };

const rotatePoint = (point: Point, cos: number, sin: number): Point => ({ x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos });

/**
 * Fit the outline into the map box. With a display rotation from circuit data (degrees,
 * counter-clockwise, as FastF1 applies MultiViewer's `rotation`) the map matches the usual TV
 * orientation; without one, the longer side is laid horizontally. Y is flipped for SVG.
 */
export function fitOutline(outline: Outline, rotationDegrees: number | null = null): MapTransform {
  let angle = 0;
  if (rotationDegrees !== null) {
    angle = (rotationDegrees * Math.PI) / 180;
  } else {
    const xs = outline.points.map((point) => point.x);
    const ys = outline.points.map((point) => point.y);
    if (Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs)) angle = Math.PI / 2;
  }
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const pts = outline.points.map((point) => rotatePoint(point, cos, sin));
  const minX = Math.min(...pts.map((point) => point.x));
  const maxX = Math.max(...pts.map((point) => point.x));
  const minY = Math.min(...pts.map((point) => point.y));
  const maxY = Math.max(...pts.map((point) => point.y));
  const scale = Math.min((MAP_WIDTH - 2 * PADDING) / (maxX - minX), (MAP_HEIGHT - 2 * PADDING) / (maxY - minY));
  return {
    cos,
    sin,
    scale,
    minX,
    maxY,
    offsetX: (MAP_WIDTH - (maxX - minX) * scale) / 2,
    offsetY: (MAP_HEIGHT - (maxY - minY) * scale) / 2,
  };
}

export function toMap(transform: MapTransform, point: Point): Point {
  const rotated = rotatePoint(point, transform.cos, transform.sin);
  return { x: round((rotated.x - transform.minX) * transform.scale + transform.offsetX), y: round((transform.maxY - rotated.y) * transform.scale + transform.offsetY) };
}

const round = (value: number) => Math.round(value * 10) / 10;

export const toPath = (points: Point[]) => points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x} ${point.y}`).join(" ");

/** SVG path for the stretch of track between two arc positions. */
export function stretchPath(outline: Outline, transform: MapTransform, from: number, to: number): string {
  return toPath(slice(outline, from, to).map((point) => toMap(transform, point)));
}

/** A point on the track in map space with the unit normal pointing away from the map centre. */
export function mapPointAt(outline: Outline, transform: MapTransform, arc: number): Point & { nx: number; ny: number } {
  const at = pointAt(outline, arc);
  const point = toMap(transform, at);
  const ahead = toMap(transform, { x: at.x + at.tx * 100, y: at.y + at.ty * 100 });
  const len = Math.hypot(ahead.x - point.x, ahead.y - point.y) || 1;
  let nx = -(ahead.y - point.y) / len;
  let ny = (ahead.x - point.x) / len;
  if (nx * (point.x - MAP_WIDTH / 2) + ny * (point.y - MAP_HEIGHT / 2) < 0) {
    nx = -nx;
    ny = -ny;
  }
  return { ...point, nx, ny };
}
