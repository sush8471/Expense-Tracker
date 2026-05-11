// ==========================================
// Personal Expense Tracker - Core Logic
// Data Layer: Browser localStorage
// ==========================================

// --- DOM Element References ---
const balanceEl = document.getElementById('balance');
const incomeEl = document.getElementById('income');
const expenseEl = document.getElementById('expense');
const listEl = document.getElementById('list');
const formEl = document.getElementById('transaction-form');
const textInput = document.getElementById('text');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const filterCategory = document.getElementById('filter-category');
const filterMonth = document.getElementById('filter-month');
const emptyState = document.getElementById('empty-state');
const incomeBar = document.getElementById('income-bar');
const expenseBar = document.getElementById('expense-bar');
const customCategoryGroup = document.getElementById('custom-category-group');
const customCategoryInput = document.getElementById('custom-category');

// --- State Management ---
let transactions = [];

// ==========================================
// 1. Initialization
// ==========================================
function init() {
    // Set today's date as default in the date picker
    dateInput.valueAsDate = new Date();

    // Load existing data from localStorage (our client-side database)
    const storedData = localStorage.getItem('expenseTransactions');
    if (storedData) {
        transactions = JSON.parse(storedData);
    }

    // Render the UI
    render();
}

// ==========================================
// 2. localStorage Helper Functions
// ==========================================
function saveToLocalStorage() {
    localStorage.setItem('expenseTransactions', JSON.stringify(transactions));
}

// ==========================================
// 3. Utility Functions
// ==========================================

// Format number as Indian Rupees
function formatMoney(amount) {
    return '₹' + parseFloat(amount).toFixed(2);
}

// Format date from YYYY-MM-DD to DD-MM-YYYY for display
function formatDate(dateString) {
    const [year, month, day] = dateString.split('-');
    return `${day}-${month}-${year}`;
}

// Generate unique ID using timestamp
function generateID() {
    return Date.now();
}

// ==========================================
// 4. Core CRUD Operations
// ==========================================

// CREATE: Add new transaction
function addTransaction(e) {
    e.preventDefault(); // Stop page reload

    const text = textInput.value.trim();
    const amount = +amountInput.value; // Unary plus converts string to number
    const type = typeInput.value;
    let category = categoryInput.value;
    const date = dateInput.value;

    // If "Others" is selected, use the value from custom input
    if (category === 'Others') {
        const customValue = customCategoryInput.value.trim();
        if (customValue === '') {
            alert('Please specify the category');
            customCategoryInput.focus();
            return;
        }
        category = customValue;
    }

    // Simple validation
    if (text === '' || amount <= 0 || date === '') {
        alert('Please fill all fields correctly');
        return;
    }

    const transaction = {
        id: generateID(),
        text: text,
        amount: amount,
        type: type,
        category: category,
        date: date
    };

    // Add to array and persist
    transactions.push(transaction);
    saveToLocalStorage();
    render();

    // Reset form fields
    textInput.value = '';
    amountInput.value = '';
    customCategoryInput.value = '';
    customCategoryGroup.style.display = 'none';
    categoryInput.value = 'Food'; 
    textInput.focus();
}

// DELETE: Remove transaction by ID
function deleteTransaction(id) {
    if (confirm('Are you sure you want to delete this transaction?')) {
        // Filter out the item with matching ID
        transactions = transactions.filter(transaction => transaction.id !== id);
        saveToLocalStorage();
        render();
    }
}

// ==========================================
// 5. Filtering Logic
// ==========================================
function getFilteredTransactions() {
    let filtered = transactions;

    const selectedCategory = filterCategory.value;
    const selectedMonth = filterMonth.value; // Format: YYYY-MM

    // Filter by Category
    if (selectedCategory !== 'all') {
        if (selectedCategory === 'Others') {
            // Show transactions that are NOT in the standard list
            const standardCategories = ['Food', 'Rent', 'Salary', 'Entertainment', 'Travel'];
            filtered = filtered.filter(t => !standardCategories.includes(t.category));
        } else {
            filtered = filtered.filter(t => t.category === selectedCategory);
        }
    }

    // Filter by Month (checks if date string starts with YYYY-MM)
    if (selectedMonth !== '') {
        filtered = filtered.filter(t => t.date.startsWith(selectedMonth));
    }

    return filtered;
}

// ==========================================
// 6. Calculation & UI Updates
// ==========================================

// Calculate totals from ALL transactions (not filtered)
function updateTotals() {
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + t.amount, 0);

    const expense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + t.amount, 0);

    const balance = income - expense;

    // Update DOM
    incomeEl.textContent = formatMoney(income);
    expenseEl.textContent = formatMoney(expense);
    balanceEl.textContent = formatMoney(balance);

    // Update CSS Visual Bar widths
    const totalFlow = income + expense;

    if (totalFlow === 0) {
        incomeBar.style.width = '0%';
        expenseBar.style.width = '0%';
    } else {
        incomeBar.style.width = ((income / totalFlow) * 100) + '%';
        expenseBar.style.width = ((expense / totalFlow) * 100) + '%';
    }
}

// ==========================================
// 7. Rendering the Transaction List
// ==========================================
function render() {
    const filtered = getFilteredTransactions();

    // Clear current list
    listEl.innerHTML = '';

    // Show or hide empty state message
    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
    } else {
        emptyState.classList.add('hidden');

        // Display newest transactions first (reverse chronological)
        [...filtered].reverse().forEach(addTransactionToDOM);
    }

    // Recalculate summary cards and visual bar
    updateTotals();
}

// Create and append a single transaction item to the list
function addTransactionToDOM(transaction) {
    const borderClass = transaction.type === 'income' ? 'income-border' : 'expense-border';

    const item = document.createElement('li');
    item.classList.add('transaction-item', borderClass);

    item.innerHTML = `
        <div class="transaction-info">
            <span class="transaction-text">${transaction.text}</span>
            <span class="transaction-meta">${transaction.category} • ${formatDate(transaction.date)}</span>
        </div>
        <span class="transaction-amount ${transaction.type}">${formatMoney(transaction.amount)}</span>
        <button class="delete-btn" title="Delete">×</button>
    `;

    // Attach delete event to this item's button
    item.querySelector('.delete-btn').addEventListener('click', () => {
        deleteTransaction(transaction.id);
    });

    listEl.appendChild(item);
}

// ==========================================
// 8. Event Listeners
// ==========================================
formEl.addEventListener('submit', addTransaction);
filterCategory.addEventListener('change', render);
filterMonth.addEventListener('change', render);

// Toggle custom category input visibility
categoryInput.addEventListener('change', () => {
    if (categoryInput.value === 'Others') {
        customCategoryGroup.style.display = 'block';
        customCategoryInput.required = true;
        customCategoryInput.focus();
    } else {
        customCategoryGroup.style.display = 'none';
        customCategoryInput.required = false;
        customCategoryInput.value = '';
    }
});

// ==========================================
// 9. Start Application
// ==========================================
init();