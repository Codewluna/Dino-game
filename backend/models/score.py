from datetime import datetime, timezone


def create_score_document(username: str, score: int) -> dict:
    """Create a score document for MongoDB insertion."""
    return {
        "username": username.strip(),
        "score": int(score),
        "timestamp": datetime.now(timezone.utc),
    }


def serialize_score(doc: dict) -> dict:
    """Serialize a MongoDB document to a JSON-safe dict."""
    return {
        "id": str(doc["_id"]),
        "username": doc["username"],
        "score": doc["score"],
        "timestamp": doc["timestamp"].isoformat() if "timestamp" in doc else None,
    }
