from flask import Blueprint, request, jsonify
from backend.database import mongo
from backend.models.score import create_score_document, serialize_score

scores_bp = Blueprint("scores", __name__)


@scores_bp.route("/save-score", methods=["POST"])
def save_score():
    """Save a player's score to MongoDB."""
    data = request.get_json()

    if not data:
        return jsonify({"error": "No data provided"}), 400

    username = data.get("username", "").strip()
    score = data.get("score")

    if not username:
        return jsonify({"error": "Username is required"}), 400
    if score is None:
        return jsonify({"error": "Score is required"}), 400
    if not isinstance(score, (int, float)) or score < 0:
        return jsonify({"error": "Score must be a non-negative number"}), 400

    doc = create_score_document(username, int(score))
    result = mongo.db.scores.insert_one(doc)

    return jsonify({
        "message": "Score saved successfully",
        "id": str(result.inserted_id),
        "username": username,
        "score": int(score),
    }), 201


@scores_bp.route("/leaderboard", methods=["GET"])
def get_leaderboard():
    """Return top 10 scores sorted descending."""
    top_scores = (
        mongo.db.scores
        .find({}, {"_id": 1, "username": 1, "score": 1, "timestamp": 1})
        .sort("score", -1)
        .limit(10)
    )

    leaderboard = [serialize_score(doc) for doc in top_scores]

    return jsonify({
        "leaderboard": leaderboard,
        "count": len(leaderboard),
    }), 200
