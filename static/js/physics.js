// physics.js — gravity, jump, and ground constants

export const PHYSICS = {
    GRAVITY: 0.55,
    JUMP_FORCE: -13.5,
    GROUND_Y_RATIO: 0.80,   // ground line as fraction of canvas height
};

/**
 * Apply gravity to a velocity value and return the new velocity.
 * @param {number} vy  current vertical velocity
 * @returns {number}   new vertical velocity
 */
export function applyGravity(vy) {
    return vy + PHYSICS.GRAVITY;
}

/**
 * Clamp a value between min and max.
 */
export function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}
