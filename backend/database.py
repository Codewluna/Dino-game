from flask_pymongo import PyMongo

mongo = PyMongo()


def init_db(app):
    """Initialize MongoDB connection."""
    app.config["MONGO_URI"] = "mongodb://localhost:27017/dino_game"
    mongo.init_app(app)
    return mongo
