// The seven grounds of the zoo in Sikkim: [x, y, how wide]. The picture of it (scripts/venue-art/zoo.glsl) and the animals that walk there (Zoo.jsx) use the same ones.
export const YARDS = [[-2.3, -1.7, 1.22], [0.65, -2.35, 1.15], [-2.75, 1.35, 1.12], [0.15, 0.55, 1.34], [3.05, -0.35, 1.08], [2.55, 2.55, 1.12], [-0.45, 3.3, 1.05]]
const PONDS = [[0.55, 0.15, 1, 1.5, 0.5], [-2.55, -2.1, 1.3, 1, 0.42], [2.2, 2.95, 1, 1.4, 0.4]]
export const pond = (x, y) => Math.min(...PONDS.map(([a, b, p, q, r]) => Math.hypot((x - a) * p, (y - b) * q) - r)) + 0.05 * Math.sin(Math.atan2(y, x) * 7 + x * 5) // how far from the water
