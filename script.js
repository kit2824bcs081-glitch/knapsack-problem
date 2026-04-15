let packages = [
    { id: 1, name: "Defibrillator", weight: 5, value: 80 },
    { id: 2, name: "First Aid Kit", weight: 3, value: 50 },
    { id: 3, name: "Emergency Rations", weight: 4, value: 40 },
    { id: 4, name: "Water Bottles", weight: 2, value: 30 },
    { id: 5, name: "Thermal Blankets", weight: 1, value: 20 },
    { id: 6, name: "Portable Battery", weight: 3, value: 45 }
];
let nextId = 7;

// DOM Elements
const itemList = document.getElementById('item-list');
const itemCount = document.getElementById('item-count');
const addForm = document.getElementById('add-form');
const optimizeBtn = document.getElementById('optimize-btn');
const maxCapacityInput = document.getElementById('max-capacity');

const resValue = document.getElementById('res-value');
const resWeight = document.getElementById('res-weight');
const resCapacity = document.getElementById('res-capacity');
const selectedList = document.getElementById('selected-list');

const dpSection = document.getElementById('dp-section');
const dpTable = document.getElementById('dp-table');

// Initialize
function init() {
    renderPackages();
    addForm.addEventListener('submit', handleAddPackage);
    optimizeBtn.addEventListener('click', runOptimization);
    
    // Sync capacity display
    resCapacity.innerText = maxCapacityInput.value;
    maxCapacityInput.addEventListener('input', (e) => {
        let val = parseInt(e.target.value);
        if (isNaN(val) || val < 1) { val = 1; }
        resCapacity.innerText = val;
    });

    // Smooth scroll offset for navbar
    document.querySelectorAll('.nav-links a').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetEl = document.getElementById(targetId);
            if (targetEl) {
                window.scrollTo({
                    top: targetEl.offsetTop - 80, // Offset for navbar
                    behavior: 'smooth'
                });
            }
        });
    });
}

function showToast(msg, type = "success") {
    if (typeof Toastify === 'undefined') return; // Fallback
    Toastify({
        text: msg,
        duration: 3000,
        close: true,
        gravity: "bottom",
        position: "right",
        style: {
            background: type === "success" 
                ? "linear-gradient(to right, #10b981, #059669)" 
                : "linear-gradient(to right, #ef4444, #dc2626)",
            borderRadius: "8px",
            color: "#fff",
            fontFamily: "'Inter', sans-serif",
            border: "1px solid rgba(255,255,255,0.1)",
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)"
        }
    }).showToast();
}

function renderPackages() {
    itemList.innerHTML = '';
    itemCount.innerText = `${packages.length} items`;

    if (packages.length === 0) {
        itemList.innerHTML = '<li class="empty-state">No packages available. Deploy new packages below.</li>';
        return;
    }

    packages.forEach(pkg => {
        const li = document.createElement('li');
        li.className = 'item-card';
        li.innerHTML = `
            <div class="item-info">
                <h4>${pkg.name}</h4>
                <div class="item-stats">
                    <span class="stat-w">⚖️ ${pkg.weight} kg</span>
                    <span class="stat-v">⭐ Val: ${pkg.value}</span>
                </div>
            </div>
            <button class="del-btn" onclick="deletePackage(${pkg.id}, '${pkg.name}')" title="Remove">✖</button>
        `;
        itemList.appendChild(li);
    });
}

function handleAddPackage(e) {
    e.preventDefault();
    const name = document.getElementById('item-name').value;
    const weight = parseInt(document.getElementById('item-weight').value);
    const value = parseInt(document.getElementById('item-value').value);

    packages.push({ id: nextId++, name, weight, value });
    renderPackages();
    showToast(`Package "${name}" deployed to inventory.`);
    
    addForm.reset();
    document.getElementById('item-name').focus();
}

window.deletePackage = function(id, name) {
    packages = packages.filter(p => p.id !== id);
    renderPackages();
    showToast(`Package "${name}" removed.`, "error");
}

// 0/1 Knapsack Algorithm Implementation
function runOptimization() {
    const W = parseInt(maxCapacityInput.value);
    const n = packages.length;

    if (isNaN(W) || W < 1) {
        showToast("Please enter a valid drone capacity.", "error");
        return;
    }

    if (n === 0) {
        showToast("Manifest is empty. Add packages first.", "error");
        return;
    }

    // Initialize DP array: (n + 1) x (W + 1)
    const dp = Array(n + 1).fill().map(() => Array(W + 1).fill(0));

    const startTime = performance.now();

    // Table building
    for (let i = 0; i <= n; i++) {
        for (let w = 0; w <= W; w++) {
            if (i === 0 || w === 0) {
                dp[i][w] = 0;
            } else if (packages[i - 1].weight <= w) {
                const includeVal = packages[i - 1].value + dp[i - 1][w - packages[i - 1].weight];
                const excludeVal = dp[i - 1][w];
                dp[i][w] = Math.max(includeVal, excludeVal);
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }

    const endTime = performance.now();

    // Backtrace to map exactly which items were chosen
    let res = dp[n][W];
    let w = W;
    const selectedIndexes = new Set();
    const traceCells = []; 

    for (let i = n; i > 0 && res > 0; i--) {
        if (res === dp[i - 1][w]) {
            continue;
        } else {
            // This item was picked
            selectedIndexes.add(i - 1); // 0-indexed reference
            res = res - packages[i - 1].value;
            traceCells.push({r: i, c: w}); 
            w = w - packages[i - 1].weight;
        }
    }

    // Metrics
    const selectedPackages = Array.from(selectedIndexes).map(idx => packages[idx]);
    const totalWeight = selectedPackages.reduce((acc, curr) => acc + curr.weight, 0);
    const totalValue = dp[n][W];

    renderResults(selectedPackages, totalValue, totalWeight);
    renderDPTable(dp, n, W, traceCells);
    
    // Add brute force processing
    renderBruteForce(W, selectedPackages, totalValue);

    showToast(`Optimal loadout calculated in ${(endTime - startTime).toFixed(2)}ms!`);
}

function renderResults(selectedPackages, totalValue, totalWeight) {
    // Number Rolling Animation
    animateValue(resValue, parseInt(resValue.innerText) || 0, totalValue, 1000);
    animateValue(resWeight, parseInt(resWeight.innerText) || 0, totalWeight, 800);

    selectedList.innerHTML = '';
    
    if (selectedPackages.length === 0) {
        selectedList.innerHTML = '<li class="empty-state">No packages can fit within the payload constraint.</li>';
        return;
    }

    selectedPackages.forEach(pkg => {
        const li = document.createElement('li');
        li.className = 'item-card';
        li.style.borderLeft = "4px solid var(--success)";
        li.innerHTML = `
            <div class="item-info">
                <h4>${pkg.name}</h4>
                <div class="item-stats">
                    <span class="stat-w">⚖️ ${pkg.weight} kg</span>
                    <span class="stat-v">⭐ Val: ${pkg.value}</span>
                </div>
            </div>
            <div style="color: var(--success); font-weight: 500; font-size: 0.9rem;">✓ Loaded</div>
        `;
        selectedList.appendChild(li);
    });

    // Button visual feedback
    const originalText = optimizeBtn.innerText;
    optimizeBtn.innerText = "Calculated!";
    optimizeBtn.style.background = "var(--success)";
    
    setTimeout(() => { 
        optimizeBtn.innerText = originalText;
        optimizeBtn.style.background = ""; // Reset to CSS defined
    }, 1500);
}

function renderDPTable(dp, n, W, traceCells) {
    dpSection.classList.remove('hidden');
    dpTable.innerHTML = '';

    // Create Header Row (Capacities)
    const thead = document.createElement('tr');
    let th = document.createElement('th');
    th.innerText = 'Package \\ Cap (w)';
    thead.appendChild(th);
    
    for (let w = 0; w <= W; w++) {
        th = document.createElement('th');
        th.innerText = w;
        thead.appendChild(th);
    }
    dpTable.appendChild(thead);

    // Create Table Rows (Items)
    for (let i = 0; i <= n; i++) {
        const tr = document.createElement('tr');
        
        // Row label mapping to item name
        let rowLabel = document.createElement('th');
        if (i === 0) {
            rowLabel.innerText = '0 - (Empty)';
        } else {
            let pName = packages[i-1].name;
            if (pName.length > 12) pName = pName.substring(0, 10) + '...';
            rowLabel.innerHTML = `i=${i} <br><small>${pName}</small>`;
            rowLabel.style.fontSize = "0.8rem";
        }
        tr.appendChild(rowLabel);

        // Individual cell generation
        for (let w = 0; w <= W; w++) {
            const td = document.createElement('td');
            td.innerText = dp[i][w];
            
            // Check if cell is in backtracking trace
            const isTrace = traceCells.some(cell => cell.r === i && cell.c === w);
            if (isTrace) {
                td.classList.add('dp-cell-selected');
                td.title = "Item included in optimal solution";
            } else if (i === n && w === W) {
                td.classList.add('dp-cell-trace'); 
                td.title = "Final optimal value";
            }
            
            tr.appendChild(td);
        }
        dpTable.appendChild(tr);
    }
}

function renderBruteForce(W, selectedPackages, maxAchievedValue) {
    const bfSection = document.getElementById('bf-section');
    const bfGiven = document.getElementById('bf-given');
    const bfTbody = document.getElementById('bf-tbody');
    const bfFinal = document.getElementById('bf-final');
    
    bfSection.classList.remove('hidden');
    bfTbody.innerHTML = '';
    
    const n = packages.length;
    const wArr = packages.map(p => p.weight);
    const vArr = packages.map(p => p.value);
    
    // 1. Given Section
    bfGiven.innerText = `Weights = [${wArr.join(', ')}]\nValues = [${vArr.join(', ')}]\nCapacity = ${W}`;
    
    // Safety check for n > 20 (Browser will crash if we run 2^20 loops for UI)
    if (n > 15) {
        bfTbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Too many packages for full Brute-Force Visualization (O(2ⁿ))</td></tr>';
        bfFinal.innerText = "Use Dynamic Programming matrix below.";
        return;
    }
    
    // 2. Generate combinations
    const totalCombos = 1 << n; // 2^n
    const selectedIds = new Set(selectedPackages.map(p => p.id));
    let finalAnswerText = '';
    
    for (let i = 1; i < totalCombos; i++) {
        let cw = 0;
        let cv = 0;
        let labels = [];
        let isTheOptimalSetFromDP = true; // Checking if this specific subset matches DP selection exactly
        let itemsInCombo = 0;
        
        for (let j = 0; j < n; j++) {
            if ((i & (1 << j)) !== 0) {
                cw += packages[j].weight;
                cv += packages[j].value;
                labels.push(`Item ${j + 1}`);
                itemsInCombo++;
                if (!selectedIds.has(packages[j].id)) {
                    isTheOptimalSetFromDP = false; 
                }
            }
        }
        
        // Ensure sizes match so it doesn't accidentally trigger subset match
        if (itemsInCombo !== selectedIds.size) {
            isTheOptimalSetFromDP = false;
        }

        const tr = document.createElement('tr');
        const tdItems = document.createElement('td');
        const tdWeight = document.createElement('td');
        const tdValue = document.createElement('td');
        const tdStatus = document.createElement('td');
        
        tdItems.innerText = labels.join(' + ');
        tdWeight.innerText = cw;
        tdValue.innerText = cv;
        
        let status = '';
        if (cw > W) {
            status = '❌ Not allowed';
            tr.style.opacity = '0.5';
        } else if (isTheOptimalSetFromDP) {
            status = '✅ Optimal';
            tr.style.background = 'rgba(16, 185, 129, 0.2)';
            tdItems.style.fontWeight = 'bold';
            
            // Build final answer text based on this combination
            finalAnswerText = `👉 Select ${tdItems.innerText}\n👉 Maximum Value = ${cv}`;
        } else {
            status = '⚠️ Sub-optimal';
        }
        
        tdStatus.innerText = status;
        
        tr.appendChild(tdItems);
        tr.appendChild(tdWeight);
        tr.appendChild(tdValue);
        tr.appendChild(tdStatus);
        
        bfTbody.appendChild(tr);
    }
    
    if (selectedPackages.length === 0) {
        finalAnswerText = "👉 Select None (No items fit constraints)\n👉 Maximum Value (∑ vᵢxᵢ) = 0";
    } else {
        // Build the mathematical sum formulas
        const vxiTerms = [];
        const wxiTerms = [];
        let totalW = 0;
        
        for (let idx = 0; idx < n; idx++) {
            const p = packages[idx];
            const xi = selectedIds.has(p.id) ? 1 : 0; // x_i is binary 0 or 1
            vxiTerms.push(`${p.value}(${xi})`);
            wxiTerms.push(`${p.weight}(${xi})`);
            totalW += p.weight * xi;
        }

        const optimalItemsStr = Array.from(selectedPackages)
            .map(p => `Item ${packages.indexOf(p) + 1}`)
            .join(' + ');

        finalAnswerText = `👉 Select ${optimalItemsStr}\n` +
            `👉 Objective Function: Maximize ∑(i=1 to n) vᵢxᵢ\n` +
            `   ∑ vᵢxᵢ = ${vxiTerms.join(' + ')} = ${maxAchievedValue}\n\n` +
            `👉 Weight Constraint Check: ∑(i=1 to n) wᵢxᵢ ≤ W\n` +
            `   ∑ wᵢxᵢ = ${wxiTerms.join(' + ')} = ${totalW} ≤ ${W} ✅`;
    }
    
    bfFinal.innerText = finalAnswerText;
}

// Utility for animating numbers smoothly
function animateValue(obj, start, end, duration) {
    if (start === end) return;
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        obj.innerHTML = Math.floor(progress * (end - start) + start);
        if (progress < 1) {
            window.requestAnimationFrame(step);
        } else {
            obj.innerHTML = end; 
        }
    };
    window.requestAnimationFrame(step);
}

document.addEventListener('DOMContentLoaded', init);
