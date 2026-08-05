/* ==========================================================================
   DEFAULT MASTER DATA & CONSTANTS
   ========================================================================== */
const DEFAULT_ITEMS = [
    "CPU", "Motherboard", "Hard Disk", "RAM", "SSD", 
    "Graphics Card", "SMPS", "Cabinet", "Monitor", 
    "Keyboard", "Mouse", "Printer", "UPS", "Networking", "Accessories"
];

const STORAGE_KEY = "KCS_QUOTATIONS_DB";
const COUNTER_KEY = "KCS_QUOTE_COUNTER";

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
    initNewForm();
});

function initNewForm() {
    // Set auto-generated date
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("quoteDate").value = today;

    // Generate Quote Number
    document.getElementById("quoteNumber").value = generateQuoteNumber();

    // Reset customer fields
    document.getElementById("custName").value = "";
    document.getElementById("custPhone").value = "";
    document.getElementById("custAddress").value = "";
    document.getElementById("custGst").value = "";
    document.getElementById("warrantyInfo").value = "Standard 1 Year Warranty";
    document.getElementById("quoteNotes").value = "";

    // Clear and populate items table with defaults
    const tbody = document.getElementById("itemsBody");
    tbody.innerHTML = "";
    
    // Pre-populate with essential hardware default rows
    const initialRows = ["CPU", "Motherboard", "RAM", "SSD", "Cabinet", "SMPS"];
    initialRows.forEach((item) => addRow(item));

    calculateTotals();
}

/* ==========================================================================
   QUOTATION NUMBER GENERATOR
   ========================================================================== */
function generateQuoteNumber() {
    let currentCounter = localStorage.getItem(COUNTER_KEY);
    if (!currentCounter) {
        currentCounter = 101; // Starting quotation number
    } else {
        currentCounter = parseInt(currentCounter, 10);
    }
    const currentYear = new Date().getFullYear().toString().substring(2);
    return `KCS/${currentYear}-${(parseInt(currentYear)+1)}/${currentCounter}`;
}

function incrementQuoteCounter() {
    let currentCounter = localStorage.getItem(COUNTER_KEY) || 101;
    localStorage.setItem(COUNTER_KEY, parseInt(currentCounter, 10) + 1);
}

/* ==========================================================================
   DYNAMIC TABLE ROW MANAGEMENT
   ========================================================================== */
function addRow(selectedItemName = "") {
    const tbody = document.getElementById("itemsBody");
    const rowCount = tbody.children.length + 1;
    const tr = document.createElement("tr");

    // Build Item Select Options
    let itemOptions = `<option value="">-- Select Item --</option>`;
    DEFAULT_ITEMS.forEach(item => {
        const isSelected = item === selectedItemName ? "selected" : "";
        itemOptions += `<option value="${item}" ${isSelected}>${item}</option>`;
    });

    tr.innerHTML = `
        <td class="sr-no" style="text-align: center;">${rowCount}</td>
        <td>
            <select class="item-name-select no-print-select" onchange="syncItemText(this)">
                ${itemOptions}
            </select>
            <input type="text" class="item-name-input" value="${selectedItemName}" placeholder="Item Name" style="display:none;">
        </td>
        <td>
            <input type="text" class="item-particulars" placeholder="Specifications/Details">
        </td>
        <td>
            <input type="number" class="item-qty" value="1" min="1" step="1" oninput="calculateRow(this)">
        </td>
        <td>
            <input type="number" class="item-rate" value="0" min="0" step="any" oninput="calculateRow(this)">
        </td>
        <td>
            <input type="text" class="item-amount" value="0.00" readonly class="readonly-input">
        </td>
        <td class="no-print" style="text-align: center;">
            <button type="button" class="btn btn-sm btn-danger" onclick="deleteRow(this)">&times;</button>
        </td>
    `;

    tbody.appendChild(tr);
    updateRowIndices();
}

function syncItemText(selectElem) {
    const inputElem = selectElem.nextElementSibling;
    inputElem.value = selectElem.value;
}

function deleteRow(btn) {
    const row = btn.closest("tr");
    row.remove();
    updateRowIndices();
    calculateTotals();
}

function updateRowIndices() {
    const rows = document.querySelectorAll("#itemsBody tr");
    rows.forEach((row, index) => {
        row.querySelector(".sr-no").innerText = index + 1;
    });
}

/* ==========================================================================
   CALCULATION ENGINE
   ========================================================================== */
function calculateRow(inputElem) {
    const row = inputElem.closest("tr");
    const qty = parseFloat(row.querySelector(".item-qty").value) || 0;
    const rate = parseFloat(row.querySelector(".item-rate").value) || 0;
    const amount = qty * rate;

    row.querySelector(".item-amount").value = amount.toFixed(2);
    calculateTotals();
}

function calculateTotals() {
    const amountInputs = document.querySelectorAll(".item-amount");
    let subtotal = 0;

    amountInputs.forEach(input => {
        subtotal += parseFloat(input.value) || 0;
    });

    const discount = parseFloat(document.getElementById("inputDiscount").value) || 0;
    const taxableTotal = Math.max(0, subtotal - discount);

    const gstRate = parseFloat(document.getElementById("inputGstRate").value) || 0;
    const totalGst = (taxableTotal * gstRate) / 100;
    const cgst = totalGst / 2;
    const sgst = totalGst / 2;

    const grandTotal = taxableTotal + totalGst;

    // Display formatted outputs
    document.getElementById("lblSubtotal").innerText = `₹${subtotal.toFixed(2)}`;
    if(document.getElementById("lblCgst")) document.getElementById("lblCgst").innerText = `₹${cgst.toFixed(2)}`;
    if(document.getElementById("lblSgst")) document.getElementById("lblSgst").innerText = `₹${sgst.toFixed(2)}`;
    document.getElementById("lblGrandTotal").innerText = `₹${Math.round(grandTotal).toFixed(2)}`;
}

/* ==========================================================================
   LOCALSTORAGE SAVE & HISTORY MANAGEMENT
   ========================================================================== */
function saveQuotation() {
    const custName = document.getElementById("custName").value.trim();
    if (!custName) {
        alert("Please enter Customer Name before saving.");
        return;
    }

    const quoteNo = document.getElementById("quoteNumber").value;
    
    // Gather Items
    const items = [];
    const rows = document.querySelectorAll("#itemsBody tr");
    rows.forEach(row => {
        const selectVal = row.querySelector(".item-name-select").value;
        const inputVal = row.querySelector(".item-name-input").value;
        items.push({
            name: selectVal || inputVal,
            particulars: row.querySelector(".item-particulars").value,
            qty: row.querySelector(".item-qty").value,
            rate: row.querySelector(".item-rate").value,
            amount: row.querySelector(".item-amount").value
        });
    });

    const quotationData = {
        quoteNo: quoteNo,
        date: document.getElementById("quoteDate").value,
        custName: custName,
        custPhone: document.getElementById("custPhone").value,
        custAddress: document.getElementById("custAddress").value,
        custGst: document.getElementById("custGst").value,
        validity: document.getElementById("valDays").value,
        delivery: document.getElementById("delTime").value,
        warranty: document.getElementById("warrantyInfo").value,
        notes: document.getElementById("quoteNotes").value,
        discount: document.getElementById("inputDiscount").value,
        gstRate: document.getElementById("inputGstRate").value,
        grandTotal: document.getElementById("lblGrandTotal").innerText,
        items: items
    };

    let history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    
    // Check if updating existing or inserting new
    const existingIndex = history.findIndex(q => q.quoteNo === quoteNo);
    if (existingIndex >= 0) {
        history[existingIndex] = quotationData;
    } else {
        history.push(quotationData);
        incrementQuoteCounter();
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    alert(`Quotation ${quoteNo} saved successfully!`);
}

function toggleHistoryModal(show) {
    const modal = document.getElementById("historyModal");
    modal.style.display = show ? "flex" : "none";
    if (show) {
        loadHistoryTable();
    }
}

function loadHistoryTable(filterText = "") {
    const tbody = document.getElementById("historyBody");
    tbody.innerHTML = "";

    const history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const filtered = history.filter(q => {
        const text = `${q.quoteNo} ${q.custName} ${q.custPhone}`.toLowerCase();
        return text.includes(filterText.toLowerCase());
    });

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;">No quotations found.</td></tr>`;
        return;
    }

    filtered.reverse().forEach(q => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td><strong>${q.quoteNo}</strong></td>
            <td>${q.date}</td>
            <td>${q.custName}</td>
            <td>${q.custPhone || '-'}</td>
            <td>${q.grandTotal}</td>
            <td>
                <button class="btn btn-sm btn-primary" onclick="reopenQuotation('${q.quoteNo}')">Open</button>
                <button class="btn btn-sm btn-danger" onclick="deleteQuotation('${q.quoteNo}')">Delete</button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function filterHistory() {
    const text = document.getElementById("searchInput").value;
    loadHistoryTable(text);
}

function reopenQuotation(quoteNo) {
    const history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const q = history.find(item => item.quoteNo === quoteNo);

    if (!q) return;

    document.getElementById("quoteNumber").value = q.quoteNo;
    document.getElementById("quoteDate").value = q.date;
    document.getElementById("custName").value = q.custName;
    document.getElementById("custPhone").value = q.custPhone;
    document.getElementById("custAddress").value = q.custAddress;
    document.getElementById("custGst").value = q.custGst;
    document.getElementById("valDays").value = q.validity;
    document.getElementById("delTime").value = q.delivery;
    document.getElementById("warrantyInfo").value = q.warranty;
    document.getElementById("quoteNotes").value = q.notes;
    document.getElementById("inputDiscount").value = q.discount;
    document.getElementById("inputGstRate").value = q.gstRate;

    // Repopulate Rows
    const tbody = document.getElementById("itemsBody");
    tbody.innerHTML = "";

    q.items.forEach(item => {
        addRow(item.name);
        const lastRow = tbody.lastElementChild;
        lastRow.querySelector(".item-particulars").value = item.particulars;
        lastRow.querySelector(".item-qty").value = item.qty;
        lastRow.querySelector(".item-rate").value = item.rate;
        lastRow.querySelector(".item-amount").value = item.amount;
    });

    calculateTotals();
    toggleHistoryModal(false);
}

function deleteQuotation(quoteNo) {
    if (!confirm(`Are you sure you want to delete ${quoteNo}?`)) return;

    let history = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    history = history.filter(q => q.quoteNo !== quoteNo);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    
    loadHistoryTable(document.getElementById("searchInput").value);
}

function newQuotation() {
    if (confirm("Start a new quotation? Unsaved changes will be lost.")) {
        initNewForm();
    }
}

/* ==========================================================================
   PDF EXPORT FUNCTIONALITY
   ========================================================================== */
function convertToPDF() {
    const element = document.getElementById("quotationDocument");
    const quoteNo = document.getElementById("quoteNumber").value || "Quotation";
    
    const opt = {
        margin:       [5, 5, 5, 5],
        filename:     `${quoteNo.replace(/[\/\\:]/g, '_')}.pdf`,
        image:        { type: 'jpeg', quality: 0.98 },
        html2canvas:  { scale: 2, useCORS: true },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Download PDF directly
    html2pdf().set(opt).from(element).save();
}