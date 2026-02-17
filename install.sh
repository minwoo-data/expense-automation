#!/bin/bash
# Receipt Processor - Installation (macOS / Linux)

set -e
echo ""
echo "===================================================="
echo "  Receipt Processor - Installation"
echo "===================================================="
echo ""

# Step 1: Python check
echo "[1/5] Checking Python..."
if ! command -v python3 &> /dev/null; then
    echo "ERROR: python3 not found!"
    echo "Install from https://www.python.org/downloads/"
    exit 1
fi
PYVER=$(python3 --version)
echo "  OK - $PYVER"
echo ""

# Step 2: Virtual environment
echo "[2/5] Setting up virtual environment..."
if [ ! -d "venv" ]; then
    python3 -m venv venv
    echo "  OK - Created venv"
else
    echo "  OK - venv exists"
fi
source venv/bin/activate
echo "  OK - venv activated"
echo ""

# Step 3: pip upgrade
echo "[3/5] Upgrading pip..."
pip install --upgrade pip --quiet 2>&1 | tail -1
echo "  OK"
echo ""

# Step 4: Install packages
echo "[4/5] Installing packages..."
pip install -r requirements.txt --quiet 2>&1 | tail -3
echo "  OK"
echo ""

# Step 5: Verify
echo "[5/5] Verifying..."
FAIL=0
for mod in flask anthropic pandas openpyxl PIL werkzeug; do
    if python3 -c "import $mod" 2>/dev/null; then
        echo "  OK: $mod"
    else
        echo "  WARN: $mod not available"
        FAIL=$((FAIL+1))
    fi
done
echo ""

# Create folders
mkdir -p uploads output logs

echo "===================================================="
if [ $FAIL -gt 0 ]; then
    echo "  WARNING: $FAIL package(s) had issues."
else
    echo "  Installation Complete!"
fi
echo ""
echo "  Next steps:"
echo "  1. Edit config.json - set your API key"
echo "  2. Run: ./run.sh"
echo "===================================================="
echo ""
