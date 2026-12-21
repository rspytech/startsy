// Dot, startsy's pixel mascot, drawn from the same code as on startsy.in (lib/dot.js). `pose` is one of its poses:
// { eyes, look, lookY, arms, mouth, mark, sq, air, walk, blink, sweat }. px = the size of one of his pixels.
import React, { useMemo } from "react";
import { PixelRatio } from "react-native";
import Svg, { Path } from "react-native-svg";
import { DOT, drawDot } from "../lib/dot";

// Records what drawDot paints on a pretend canvas and turns it into one path per colour.
function paths(pose) {
    const grid = new Map();
    const pen = { clearRect() {}, fillRect(x, y) { grid.set(y * DOT.W + x, this.fillStyle); } };
    drawDot(pen, pose);
    const out = {};
    for (const [at, color] of grid) {
        const s = color.startsWith("#") ? 1.06 : 1; // solid pixels overlap a hair, so no lines show between them
        out[color] = `${out[color] || ""}M${at % DOT.W} ${Math.floor(at / DOT.W)}h${s}v${s}h-${s}z`;
    }
    return Object.entries(out);
}

export const dotPx = (n) => PixelRatio.roundToNearestPixel(n);

function Dot({ pose = {}, px = 3 }) {
    const key = JSON.stringify(pose);
    const list = useMemo(() => paths(pose), [key]);
    const size = dotPx(px);
    return (
        <Svg width={DOT.W * size} height={DOT.H * size} viewBox={`0 0 ${DOT.W} ${DOT.H}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {list.map(([color, d]) => (
                <Path key={color} d={d} fill={color} />
            ))}
        </Svg>
    );
}
export default React.memo(Dot, (a, b) => a.px === b.px && JSON.stringify(a.pose) === JSON.stringify(b.pose));
