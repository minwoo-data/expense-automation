"""
demo_app.py - 보다 (Boda): minimal receipt-reading demo (split-pane UI).

A tiny showcase of the OCR -> structured-output engine that already powers
this repo. Drop a receipt on the left, see how the model read it on the right.

It reuses the existing engine unchanged:
  - ReceiptProcessor (processor.py)  -> OCR + structured extraction + validation
  - Provider chain (providers.py)    -> Gemini 2.5 Flash primary, Claude fallback

This is intentionally separate from app.py (the full batch + Excel app) so the
demo stays small and easy to read.

Run:
    python demo_app.py
    # open http://127.0.0.1:5001

API key — pick ONE (checked in this order):
  1. A user-global file (keeps the secret out of the repo entirely):
         ~/.config/boda/config.json
         { "gemini_api_key": "...", "anthropic_api_key": "..." }
  2. GEMINI_API_KEY / ANTHROPIC_API_KEY in the environment (or a local .env).
  3. config.json in the project (copy from config.example.json).

Non-secret settings (ocr / validation / excel options) come from config.json if
present, otherwise the committed config.example.json defaults — so the demo runs
with just the global key file and no config.json at all.
"""

import json
import os
import tempfile

from flask import Flask, jsonify, render_template, request

from processor import ReceiptProcessor

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE_DIR, "config.json")
CONFIG_EXAMPLE_PATH = os.path.join(BASE_DIR, "config.example.json")
USER_KEY_PATH = os.path.join(
    os.path.expanduser("~"), ".config", "boda", "config.json"
)
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png", "pdf", "webp"}
MAX_FILE_BYTES = 15 * 1024 * 1024  # 15 MB

# Optional .env support (GEMINI_API_KEY / ANTHROPIC_API_KEY).
try:
    from dotenv import load_dotenv

    load_dotenv(os.path.join(BASE_DIR, ".env"))
except Exception:
    pass


def _load_user_global_keys():
    """Load API keys from ~/.config/boda/config.json into the
    environment (without overriding keys already set there). This keeps the
    secret outside the project directory and reusable across clones."""
    try:
        with open(USER_KEY_PATH, "r", encoding="utf-8") as f:
            keys = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return
    mapping = {
        "gemini_api_key": "GEMINI_API_KEY",
        "anthropic_api_key": "ANTHROPIC_API_KEY",
    }
    for file_key, env_key in mapping.items():
        val = keys.get(file_key)
        if val and not val.startswith("YOUR_") and not os.environ.get(env_key):
            os.environ[env_key] = val


_load_user_global_keys()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = MAX_FILE_BYTES

# Lazily initialize the engine so a missing API key shows a friendly message
# in the UI instead of crashing the server on startup.
_processor = None
_init_error = None


def get_processor():
    """Return a ready ReceiptProcessor, or None if it could not initialize."""
    global _processor, _init_error
    if _processor is not None or _init_error is not None:
        return _processor

    # Non-secret settings: prefer config.json, fall back to the committed
    # config.example.json so the demo runs with just a global key file.
    settings_path = CONFIG_PATH if os.path.exists(CONFIG_PATH) else CONFIG_EXAMPLE_PATH
    try:
        with open(settings_path, "r", encoding="utf-8") as f:
            config = json.load(f)
    except FileNotFoundError:
        _init_error = "No config found (config.json / config.example.json both missing)."
        return None
    except json.JSONDecodeError as e:
        _init_error = f"{os.path.basename(settings_path)} is malformed: {e}"
        return None

    # Let the global key file / env override placeholder keys carried in by
    # config.example.json — otherwise "YOUR_..." shadows the real key.
    for prov, env_key in (("gemini", "GEMINI_API_KEY"), ("claude", "ANTHROPIC_API_KEY")):
        section = config.setdefault(prov, {})
        current = section.get("api_key", "") or ""
        if (not current or current.startswith("YOUR_")) and os.environ.get(env_key):
            section["api_key"] = os.environ[env_key]

    try:
        _processor = ReceiptProcessor(config)
    except ValueError:
        # Raised when no provider has a usable (non-placeholder) API key.
        _init_error = (
            "No API key found. Create " + USER_KEY_PATH + ' with '
            '{"gemini_api_key": "..."} — or set GEMINI_API_KEY in your env.'
        )
        return None

    return _processor


def _ext_ok(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route("/")
def index():
    return render_template("demo.html")


@app.route("/api/read", methods=["POST"])
def read_receipt():
    """Accept one image, run the engine, return the structured result as JSON."""
    proc = get_processor()
    if proc is None:
        return jsonify({"success": False, "error": _init_error}), 503

    if "file" not in request.files:
        return jsonify({"success": False, "error": "No file provided."}), 400

    file = request.files["file"]
    if not file.filename:
        return jsonify({"success": False, "error": "Empty filename."}), 400
    if not _ext_ok(file.filename):
        allowed = ", ".join(sorted(ALLOWED_EXTENSIONS))
        return jsonify({"success": False, "error": f"Unsupported type. Allowed: {allowed}"}), 400

    suffix = "." + file.filename.rsplit(".", 1)[1].lower()
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(file.read())
            tmp_path = tmp.name
        result = proc.process_receipt(tmp_path)
    finally:
        if tmp_path:
            try:
                os.remove(tmp_path)
            except OSError:
                pass

    return jsonify(result)


@app.route("/health")
def health():
    proc = get_processor()
    return jsonify({
        "ok": proc is not None,
        "providers": getattr(proc, "providers", []) if proc else [],
        "error": _init_error,
    })


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5001"))
    print("=" * 48)
    print("  Boda - receipt reader demo")
    print(f"  -> http://127.0.0.1:{port}")
    print("=" * 48)
    # Surface engine status at startup (non-fatal).
    if get_processor() is None:
        print(f"  [!] Engine not ready: {_init_error}")
    else:
        print(f"  Providers: {', '.join(_processor.providers)}")
    app.run(host="127.0.0.1", port=port, debug=False)
