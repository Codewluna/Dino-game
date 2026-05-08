// collision.js — AABB collision detection

/**
 * Axis-Aligned Bounding Box collision check.
 * @param {{x,y,w,h}} a
 * @param {{x,y,w,h}} b
 * @returns {boolean}
 */
export function aabbCollides(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}
