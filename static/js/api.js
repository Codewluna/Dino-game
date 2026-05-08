// api.js — Flask API communication

const BASE_URL = "";  // Same origin (Flask serves the HTML)

/**
 * Save a score to the backend.
 * @param {string} username
 * @param {number} score
 * @returns {Promise<object>}
 */
export async function saveScore(username, score) {
    try {
        const res = await fetch(`${BASE_URL}/api/save-score`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, score }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (err) {
        console.error("saveScore error:", err);
        return null;
    }
}

/**
 * Fetch the top 10 leaderboard entries.
 * @returns {Promise<Array>}
 */
export async function fetchLeaderboard() {
    try {
        const res = await fetch(`${BASE_URL}/api/leaderboard`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data.leaderboard || [];
    } catch (err) {
        console.error("fetchLeaderboard error:", err);
        return [];
    }
}
