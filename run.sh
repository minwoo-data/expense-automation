#!/bin/bash
# Receipt Processor - Run (macOS / Linux)

mkdir -p uploads output logs

# Activate venv if exists
if [ -f "venv/bin/activate" ]; then
    source venv/bin/activate
fi

# Check API key
if grep -q "YOUR_API_KEY_HERE" config.json 2>/dev/null; then
    echo ""
    echo "ERROR: API key not set!"
    echo "Edit config.json and replace YOUR_API_KEY_HERE with your key."
    echo ""
    exit 1
fi

echo ""
echo "===================================================="
echo "  Receipt Processor"
echo "===================================================="
echo ""
echo "  Starting server..."
echo "  Stop: Ctrl + C"
echo "===================================================="
echo ""

# Open browser after 2 seconds (background)
(sleep 2 && open "http://localhost:5000" 2>/dev/null || xdg-open "http://localhost:5000" 2>/dev/null) &

python3 app.py
