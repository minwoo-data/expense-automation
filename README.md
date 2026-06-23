# 보다 (Boda)

> **보다** — Korean for *"to see."* A vision model sees your receipts and turns them into structured data.

Automatically extract structured data from receipt images using a multi-provider vision OCR engine (Gemini 2.5 Flash primary, Claude fallback) and generate formatted Excel reports.

> **Status:** Active Development — core features complete, enhancements in progress

---

## What It Does

1. Drag & drop receipt images (JPG, PNG, PDF) into the web UI
2. A vision model (Gemini 2.5 Flash, falling back to Claude) extracts vendor, date, subtotal, tax, tip, total, category, and more
3. Cross-validates amounts (subtotal + tax + tip = total) with confidence scoring
4. Flags low-confidence items for manual review
5. Downloads everything as a formatted Excel file (All Receipts / Needs Review / Summary)

---

## Tech Stack

| Layer | Tech |
|-------|------|
| Backend | Python, Flask |
| AI / OCR | Gemini 2.5 Flash (primary) → Claude (fallback), per-provider circuit breaker |
| Image Processing | Pillow, PyMuPDF |
| Excel | pandas, openpyxl |
| Frontend | HTML, Tailwind CSS, Vanilla JS |

---

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/minwoo-data/boda.git
cd boda
```

**Windows:**
```
install.bat
```

**macOS / Linux:**
```bash
chmod +x install.sh run.sh
./install.sh
```

### 2. Set API Keys

Copy the example config and add your provider key(s):

```bash
cp config.example.json config.json
```

```json
"gemini": { "api_key": "AIza...your-gemini-key" },
"claude": { "api_key": "sk-ant-...your-anthropic-key" }
```

Gemini is the primary provider and Claude is the fallback. Setting just one
key also works — the engine uses whichever provider(s) have a key, in the
order given by `ocr.provider_priority` in `config.json`.

Or use a `.env` file:
```
GEMINI_API_KEY=AIza...your-gemini-key
ANTHROPIC_API_KEY=sk-ant-...your-anthropic-key
```

### 3. Run

**Windows:** `run.bat` | **macOS/Linux:** `./run.sh`

Open `http://localhost:5000` in your browser.

---

## Project Structure

```
receipt-scanner/
├── app.py                  # Flask server (routing, security, file handling)
├── processor.py            # OCR orchestrator (provider fallback, parsing, validation)
├── providers.py            # Gemini + Claude provider calls, circuit breaker, JSON parse
├── sanitizer.py            # Prompt-injection defense + response sanitizing
├── excel_generator.py      # Excel report generator (formatting, formulas, sheets)
├── config.example.json     # Configuration template
├── requirements.txt
├── templates/
│   └── index.html
├── static/
│   ├── style.css
│   ├── animations.css
│   └── script.js
├── install.sh / install.bat
└── run.sh / run.bat
```

---

## Features

**Receipt Analysis**
- Structured data extraction via a multi-provider vision engine (Gemini → Claude fallback)
- Supports JPEG, PNG, WebP, PDF (PDF uses PyMuPDF → pdf2image → raw PDF fallback chain)
- Auto EXIF rotation correction and image resizing
- Date normalization across multiple formats → MM/DD/YYYY
- Auto-categorization into 10 expense categories with fuzzy matching

**Validation & Confidence**
- Amount cross-validation (subtotal + tax + tip = total, $0.02 tolerance)
- Confidence-based auto/review classification (configurable thresholds)
- Required field validation and amount range checks

**Security**
- Prompt-injection defense (multilingual patterns) + response sanitizing
- File extension + magic byte dual verification
- UUID-based filename sanitization
- Per-IP rate limiting
- Localhost-only binding

**Excel Reports**
- 3 sheets: All Receipts / Needs Review / Summary
- SUM formulas, auto-filter, freeze panes, zebra striping
- Category-level aggregation

---

## Roadmap

### Token Optimization
- [ ] Enhanced image preprocessing (crop, contrast) to reduce token usage
- [ ] Low-res first pass → high-res retry on failure (2-pass strategy)
- [ ] Prompt caching for batch processing
- [ ] Response schema optimization to minimize output tokens

### Prompt Engineering
- [ ] Few-shot examples per receipt type
- [ ] Receipt type detection → type-specific prompts
- [ ] Improved handwriting recognition (tips, signatures)
- [ ] Multi-language receipt support

### Dashboard
- [ ] Monthly/category spending visualization
- [ ] Trend analysis charts
- [ ] Inline editing for flagged items
- [ ] Processing history and statistics

### Infrastructure
- [ ] SQLite/PostgreSQL persistence
- [ ] User authentication
- [ ] Docker support
- [ ] CI/CD pipeline

---

## Supported Files

| Format | Extensions | Max Size |
|--------|-----------|----------|
| JPEG | .jpg, .jpeg | 15MB |
| PNG | .png | 15MB |
| PDF | .pdf | 15MB |
| WebP | .webp | 15MB |

Up to 100 files per batch.

---

## API Cost

Gemini 2.5 Flash (the primary provider) keeps per-receipt OCR very cheap;
Claude is only invoked on fallback. Actual cost varies by image size and
complexity. The engine minimizes tokens through image resizing, JSON-only
responses, and the provider fallback chain (a successful provider is never
double-charged against the fallback).

---

## Troubleshooting

| Issue | Solution |
|-------|---------|
| `python not found` | Install Python 3.9+ and add to PATH |
| API key error | Check config.json or .env file |
| Port 5000 in use | Auto-tries 5001, 5002, 8080, 8888 |
| ModuleNotFoundError | Re-run install.bat or install.sh |

---

## Security Notes

- Runs on localhost only (no external access)
- `config.json` is in `.gitignore` — never commit it
- Uploaded images are auto-deleted after processing
- Images are sent to the configured provider APIs (Google Gemini / Anthropic) over HTTPS

---

## License

MIT

---

*Powered by Google Gemini + Claude (Anthropic)*
