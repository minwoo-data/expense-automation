# Receipt Reader — live demo

A tiny split-pane web demo of this repo's OCR → structured-output engine.
**Drop a receipt on the left, see how the model read it on the right.**

It reuses the existing engine unchanged (`processor.py`, `providers.py`) — this
is just a thin, easy-to-read UI on top of it. The full batch + Excel app lives
in `app.py`; this demo is `demo_app.py`.

---

## 1. Install

```bash
git clone https://github.com/minwoo-data/expense-automation.git
cd expense-automation
pip install -r requirements.txt
```

## 2. Add your API key  👈 the only setup step

The demo looks for a key in three places, in this order. **Pick one.**

**(Recommended) A user-global file — keeps the secret out of the repo entirely:**

```
~/.config/receipt-reader/config.json        (Windows: C:\Users\<you>\.config\receipt-reader\config.json)
```
```json
{ "gemini_api_key": "PASTE_YOUR_GEMINI_KEY", "anthropic_api_key": "" }
```
The key lives outside the project, so it can never be committed and is reused
across every clone. No `config.json` needed — the demo falls back to
`config.example.json` for non-secret settings.

**Or environment variable:**
```bash
export GEMINI_API_KEY=...        # (or ANTHROPIC_API_KEY); a local .env works too
```

**Or in-project `config.json`:**
```bash
cp config.example.json config.json   # then edit gemini.api_key
```

Get a key:
- **Gemini (recommended, free tier):** https://aistudio.google.com/apikey
- **Claude (optional fallback):** https://console.anthropic.com/

> ⚠️ Never commit a real key. `config.json` and `.env` are already git-ignored,
> and the `~/.config` file lives outside the repo by design.

## 3. Run

```bash
python demo_app.py
```

Open **http://127.0.0.1:5001** and drop a receipt image (JPG / PNG / PDF / WEBP).

---

## What you'll see

| Left | Right |
|------|-------|
| Drag & drop zone + image preview | Structured fields the model extracted (vendor, date, subtotal, tax, tip, total, category…), a **confidence** badge, a **needs-review** flag, and the raw JSON |

No data is stored — uploads are processed in memory and immediately discarded.
