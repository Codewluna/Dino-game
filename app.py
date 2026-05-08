from flask import Flask, render_template
from flask_cors import CORS
from backend.database import init_db
from backend.routes.scores import scores_bp

app = Flask(__name__)
CORS(app)

# Initialize database connection
init_db(app)

# Register blueprints
app.register_blueprint(scores_bp, url_prefix="/api")

@app.route("/")
def index():
    return render_template("index.html")


if __name__ == "__main__":
    app.run(debug=True, port=5000)
