/**
 * script.js - Frontend Logic
 * Receipt Processor v1.0
 *
 * Drag & Drop strategy:
 * - All child elements inside #drop-zone have pointer-events:none (set in HTML)
 * - This means ALL drag/drop/click events hit #drop-zone directly
 * - No child element can steal events = no flicker, no missed drops
 * - #drag-overlay also has pointer-events:none = drops pass through to #drop-zone
 * - document-level dragover/drop are blocked to prevent browser opening files
 */

"use strict";

// =========================================================================
// State
// =========================================================================
let files = [];
let processedCount = 0;
let totalFiles = 0;
let results = [];

// =========================================================================
// DOM refs
// =========================================================================
const $ = (id) => document.getElementById(id);

const dropZone       = $("drop-zone");
const dragOverlay    = $("drag-overlay");
const fileInput      = $("file-input");
const filesContainer = $("files-container");
const filesList      = $("files-list");
const fileCountSpan  = $("file-count");
const clearFilesBtn  = $("clear-files-btn");
const processBtn     = $("process-btn");
const processingContainer = $("processing-container");
const processingList = $("processing-list");
const progressBar    = $("progress-bar");
const progressText   = $("progress-text");
const progressPercent = $("progress-percent");
const completeContainer = $("complete-container");
const downloadBtn    = $("download-btn");
const newBatchBtn    = $("new-batch-btn");

// =========================================================================
// Constants
// =========================================================================
const VALID_EXT = new Set(["jpg", "jpeg", "png", "pdf", "webp"]);
const MAX_SIZE  = 15 * 1024 * 1024; // 15MB
const MAX_FILES = 100;

// =========================================================================
// Drag & Drop
// =========================================================================

// 1) Block browser default file-open behavior EVERYWHERE
document.addEventListener("dragover", (e) => { e.preventDefault(); }, false);
document.addEventListener("drop",     (e) => { e.preventDefault(); }, false);

// 2) Click to browse
dropZone.addEventListener("click", (e) => {
    // Don't trigger if clicking on the overlay somehow
    if (e.target === fileInput) return;
    fileInput.click();
});

// 3) Drag enter/over/leave/drop on the drop zone
let dragCounter = 0;

dropZone.addEventListener("dragenter", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter++;
    if (dragCounter === 1) {
        dragOverlay.classList.remove("hidden");
    }
}, false);

dropZone.addEventListener("dragover", (e) => {
    e.preventDefault();
    e.stopPropagation();
    // This is CRITICAL - without this, browser won't allow drop
    e.dataTransfer.dropEffect = "copy";
}, false);

dropZone.addEventListener("dragleave", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter--;
    if (dragCounter <= 0) {
        dragCounter = 0;
        dragOverlay.classList.add("hidden");
    }
}, false);

dropZone.addEventListener("drop", (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter = 0;
    dragOverlay.classList.add("hidden");

    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(Array.from(e.dataTransfer.files));
    }
}, false);

// 4) File input change (browse button)
fileInput.addEventListener("change", (e) => {
    if (e.target.files.length > 0) {
        handleFiles(Array.from(e.target.files));
    }
    fileInput.value = "";
});

// =========================================================================
// File handling
// =========================================================================
function handleFiles(newFiles) {
    let added = 0;

    for (const file of newFiles) {
        if (files.length >= MAX_FILES) {
            toast("Max " + MAX_FILES + " files", "warning");
            break;
        }

        const ext = file.name.split(".").pop().toLowerCase();

        if (!VALID_EXT.has(ext)) {
            toast(file.name + ": unsupported format", "error");
            continue;
        }

        if (file.size > MAX_SIZE) {
            toast(file.name + ": exceeds 15MB", "error");
            continue;
        }

        // Duplicate check (same name + same size)
        if (files.some((f) => f.name === file.name && f.size === file.size)) {
            toast(file.name + ": duplicate", "warning");
            continue;
        }

        files.push(file);
        added++;
    }

    if (added > 0) {
        totalFiles = files.length;
        renderFilesList();
        filesContainer.classList.remove("hidden");
        toast(added + " file(s) added", "success");
    }
}

// =========================================================================
// Status config
// =========================================================================
const STATUS = {
    pending: {
        bg: "bg-slate-50 border-slate-200",
        icon: '<svg class="w-7 h-7 text-slate-300" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z"/></svg>',
        badge: '<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-slate-600">Pending</span>',
        sub: "text-slate-400",
    },
    processing: {
        bg: "bg-blue-50 border-blue-300 animate-pulse-slow",
        icon: '<svg class="animate-spin h-7 w-7 text-blue-500" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>',
        badge: '<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-200 text-blue-700">Processing</span>',
        sub: "text-blue-500",
    },
    success: {
        bg: "bg-emerald-50 border-emerald-300",
        icon: '<svg class="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"/></svg>',
        badge: '<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-200 text-emerald-700">Done</span>',
        sub: "text-emerald-600",
    },
    warning: {
        bg: "bg-amber-50 border-amber-300",
        icon: '<svg class="w-7 h-7 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
        badge: '<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-200 text-amber-700">Review</span>',
        sub: "text-amber-600",
    },
    error: {
        bg: "bg-red-50 border-red-300",
        icon: '<svg class="w-7 h-7 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>',
        badge: '<span class="px-2 py-0.5 rounded-full text-xs font-medium bg-red-200 text-red-700">Error</span>',
        sub: "text-red-500",
    },
};

function makeRow(file, idx, status, subtitle) {
    const c = STATUS[status] || STATUS.pending;
    const sub = subtitle || (status === "pending" ? fmtSize(file.size) : status === "processing" ? "Analyzing..." : "");
    const div = document.createElement("div");
    div.id = "file-" + idx;
    div.className = "flex items-center justify-between p-3 rounded-lg border-2 transition-all text-sm " + c.bg;
    div.innerHTML =
        '<div class="flex items-center space-x-3 min-w-0 flex-1"><div class="flex-shrink-0">' + c.icon +
        '</div><div class="min-w-0"><p class="font-medium text-slate-700 truncate">' + esc(file.name) +
        '</p><p class="text-xs ' + c.sub + '">' + sub +
        "</p></div></div>" +
        '<div class="flex-shrink-0 ml-3">' + c.badge + "</div>";
    return div;
}

function renderFilesList() {
    filesList.innerHTML = "";
    fileCountSpan.textContent = files.length;
    files.forEach((f, i) => filesList.appendChild(makeRow(f, i, "pending")));
}

function updateRow(idx, status, subtitle) {
    const el = document.getElementById("file-" + idx);
    if (el) el.replaceWith(makeRow(files[idx], idx, status, subtitle));
}

// =========================================================================
// Processing
// =========================================================================
processBtn.addEventListener("click", startProcessing);

async function startProcessing() {
    if (!files.length) {
        toast("Add files first", "warning");
        return;
    }

    await fetch("/reset", { method: "POST" });

    filesContainer.classList.add("hidden");
    processingContainer.classList.remove("hidden");
    processingList.innerHTML = "";
    files.forEach((f, i) => processingList.appendChild(makeRow(f, i, "pending")));

    processedCount = 0;
    results = [];
    updateProgress(0);

    for (let i = 0; i < files.length; i++) {
        await processOne(i);
    }
    showComplete();
}

async function processOne(idx) {
    updateRow(idx, "processing");

    try {
        const fd = new FormData();
        fd.append("file", files[idx]);

        const resp = await fetch("/upload", { method: "POST", body: fd });
        if (!resp.ok) {
            const e = await resp.json().catch(() => ({}));
            throw new Error(e.error || "HTTP " + resp.status);
        }

        const r = await resp.json();
        r._filename = files[idx].name;
        results.push(r);
        processedCount++;
        updateProgress(processedCount);

        if (r.success) {
            if (r.needs_review) {
                updateRow(idx, "warning", (r.issue || "Review needed") + " (" + Math.round(r.confidence * 100) + "%)");
            } else {
                const d = r.data || {};
                updateRow(idx, "success", "$" + (d.total || 0).toFixed(2) + " | " + (d.category || "?") + " | " + Math.round((r.confidence || 0) * 100) + "%");
            }
        } else {
            updateRow(idx, "error", r.error || "Processing failed");
        }
    } catch (err) {
        results.push({ success: false, error: err.message, _filename: files[idx].name });
        processedCount++;
        updateProgress(processedCount);
        updateRow(idx, "error", err.message || "Processing failed");
    }

    await new Promise((r) => setTimeout(r, 300));
}

// =========================================================================
// Progress
// =========================================================================
function updateProgress(count) {
    const pct = totalFiles > 0 ? Math.round((count / totalFiles) * 100) : 0;
    progressBar.style.width = pct + "%";
    progressPercent.textContent = pct + "%";
    progressText.textContent = count + " / " + totalFiles;
}

// =========================================================================
// Complete
// =========================================================================
function showComplete() {
    processingContainer.classList.add("hidden");
    completeContainer.classList.remove("hidden");

    const ok = results.filter((r) => r.success && !r.needs_review);
    const rev = results.filter((r) => r.needs_review);
    const amt = results.filter((r) => r.success && r.data).reduce((s, r) => s + (r.data.total || 0), 0);

    animateNum($("summary-total"), totalFiles);
    animateNum($("summary-success"), ok.length);
    animateNum($("summary-review"), rev.length);
    $("summary-amount").textContent = "$" + amt.toFixed(2);

    if (rev.length) {
        $("review-items").classList.remove("hidden");
        const ul = $("review-list");
        ul.innerHTML = "";
        rev.forEach((r) => {
            const li = document.createElement("li");
            const fname = r._filename || "unknown";
            const vendor = r.data ? r.data.vendor : "?";
            li.textContent = fname + " → " + vendor + ": " + (r.issue || "Low confidence") + " (" + Math.round((r.confidence || 0) * 100) + "%)";
            ul.appendChild(li);
        });
    }

    animateNum($("total-processed"), totalFiles);
}

// =========================================================================
// Download / New Batch / Clear
// =========================================================================
downloadBtn.addEventListener("click", async () => {
    try {
        downloadBtn.disabled = true;
        downloadBtn.textContent = "Generating...";

        const resp = await fetch("/download");
        if (!resp.ok) throw new Error("Download failed");

        const blob = await resp.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const now = new Date();
        a.download = "receipts_" + now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + ".xlsx";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        toast("Excel downloaded!", "success");
    } catch (err) {
        toast("Download failed: " + err.message, "error");
    } finally {
        downloadBtn.disabled = false;
        downloadBtn.innerHTML =
            '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg><span>Download Excel</span>';
    }
});

newBatchBtn.addEventListener("click", async () => {
    await fetch("/reset", { method: "POST" });
    files = [];
    processedCount = 0;
    totalFiles = 0;
    results = [];
    filesContainer.classList.add("hidden");
    processingContainer.classList.add("hidden");
    completeContainer.classList.add("hidden");
    $("review-items").classList.add("hidden");
    toast("Ready for new batch", "info");
});

clearFilesBtn.addEventListener("click", () => {
    files = [];
    totalFiles = 0;
    filesContainer.classList.add("hidden");
    toast("Files cleared", "info");
});

// =========================================================================
// Utilities
// =========================================================================
function fmtSize(b) {
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(0) + " KB";
    return (b / 1048576).toFixed(1) + " MB";
}

function esc(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}

function animateNum(el, target) {
    const dur = 800;
    const step = 16;
    const inc = target / (dur / step);
    let cur = 0;
    const t = setInterval(() => {
        cur += inc;
        if (cur >= target) {
            cur = target;
            clearInterval(t);
        }
        el.textContent = Math.round(cur);
    }, step);
}

function toast(msg, type) {
    const colors = { success: "bg-emerald-500", error: "bg-red-500", warning: "bg-amber-500", info: "bg-blue-500" };
    const c = $("toast-container");
    const el = document.createElement("div");
    el.className = (colors[type] || colors.info) + " text-white text-sm px-5 py-3 rounded-lg shadow-lg toast-enter max-w-sm";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
        el.classList.remove("toast-enter");
        el.classList.add("toast-exit");
        setTimeout(() => el.remove(), 350);
    }, 3000);
}
