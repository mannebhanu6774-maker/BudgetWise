const transactionForm = document.getElementById("transactionForm");
const titleInput = document.getElementById("title");
const themeToggle = document.getElementById("themeToggle");
const amountInput = document.getElementById("amount");
const categoryInput = document.getElementById("category");
const typeInput = document.getElementById("type");
const dateInput = document.getElementById("date");

const totalIncomeEl = document.getElementById("totalIncome");
const totalExpenseEl = document.getElementById("totalExpense");
const balanceEl = document.getElementById("balance");
const transactionListEl = document.getElementById("transactionList");

const searchInput = document.getElementById("searchInput");
const filterTypeInput = document.getElementById("filterType");
const filterCategoryInput = document.getElementById("filterCategory");

const formHeading = document.getElementById("formHeading");
const submitBtn = document.getElementById("submitBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let expenseChart = null;
let editTransactionId = null;

dateInput.value = new Date().toISOString().split("T")[0];

function formatCurrency(value) {
  return `₹${value.toLocaleString("en-IN")}`;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

function applyTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark-mode");
    themeToggle.textContent = "☀️ Light Mode";
  } else {
    document.body.classList.remove("dark-mode");
    themeToggle.textContent = "🌙 Dark Mode";
  }
}

function loadTheme() {
  const savedTheme = localStorage.getItem("theme") || "light";
  applyTheme(savedTheme);
}

function resetForm() {
  transactionForm.reset();
  dateInput.value = new Date().toISOString().split("T")[0];
  editTransactionId = null;
  formHeading.textContent = "Add Transaction";
  submitBtn.textContent = "Add Transaction";
  cancelEditBtn.classList.add("hidden");
}

function calculateTotals() {
  let income = 0;
  let expense = 0;

  transactions.forEach(transaction => {
    if (transaction.type === "income") {
      income += transaction.amount;
    } else {
      expense += transaction.amount;
    }
  });

  totalIncomeEl.textContent = formatCurrency(income);
  totalExpenseEl.textContent = formatCurrency(expense);
  balanceEl.textContent = formatCurrency(income - expense);
}

function getFilteredTransactions() {
  const searchText = searchInput.value.trim().toLowerCase();
  const filterType = filterTypeInput.value;
  const filterCategory = filterCategoryInput.value;

  return transactions.filter(transaction => {
    const matchesSearch = transaction.title.toLowerCase().includes(searchText);
    const matchesType = filterType === "all" || transaction.type === filterType;
    const matchesCategory =
      filterCategory === "all" || transaction.category === filterCategory;

    return matchesSearch && matchesType && matchesCategory;
  });
}

function renderTransactions() {
  const filteredTransactions = getFilteredTransactions();

  if (filteredTransactions.length === 0) {
    transactionListEl.innerHTML = `<p class="empty-state">No matching transactions found.</p>`;
    return;
  }

  const reversedTransactions = [...filteredTransactions].reverse();

  transactionListEl.innerHTML = reversedTransactions
    .map(transaction => {
      return `
        <div class="transaction-item">
          <div class="transaction-info">
            <div class="transaction-title">${transaction.title}</div>
            <div class="transaction-meta">
              <span>${transaction.category}</span>
              <span>${transaction.type}</span>
              <span>${formatDate(transaction.date)}</span>
            </div>
          </div>

          <div class="transaction-amount ${
            transaction.type === "income" ? "amount-income" : "amount-expense"
          }">
            ${transaction.type === "income" ? "+" : "-"}${formatCurrency(transaction.amount)}
          </div>

          <div class="transaction-actions">
            <button class="edit-btn" onclick="editTransaction(${transaction.id})">Edit</button>
            <button class="delete-btn" onclick="deleteTransaction(${transaction.id})">Delete</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function getExpenseCategoryData() {
  const expenseTransactions = transactions.filter(t => t.type === "expense");
  const categoryTotals = {};

  expenseTransactions.forEach(transaction => {
    if (categoryTotals[transaction.category]) {
      categoryTotals[transaction.category] += transaction.amount;
    } else {
      categoryTotals[transaction.category] = transaction.amount;
    }
  });

  return {
    labels: Object.keys(categoryTotals),
    values: Object.values(categoryTotals)
  };
}

function renderChart() {
  const ctx = document.getElementById("expenseChart").getContext("2d");
  const { labels, values } = getExpenseCategoryData();

  if (expenseChart) {
    expenseChart.destroy();
  }

  expenseChart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels.length ? labels : ["No Expenses Yet"],
      datasets: [
        {
          data: values.length ? values : [1],
          backgroundColor: values.length
            ? ["#2563eb", "#16a34a", "#dc2626", "#f59e0b", "#7c3aed", "#0ea5e9", "#64748b", "#14b8a6", "#f97316"]
            : ["#cbd5e1"],
          borderColor: "#ffffff",
          borderWidth: 2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom"
        }
      }
    }
  });
}

function renderAll() {
  calculateTotals();
  renderTransactions();
  renderChart();
}

transactionForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const title = titleInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;
  const type = typeInput.value;
  const date = dateInput.value;

  if (!title || !amount || amount <= 0 || !category || !type || !date) {
    alert("Enter valid transaction details.");
    return;
  }

  if (editTransactionId) {
    transactions = transactions.map(transaction =>
      transaction.id === editTransactionId
        ? {
            ...transaction,
            title,
            amount,
            category,
            type,
            date
          }
        : transaction
    );
  } else {
    const newTransaction = {
      id: Date.now(),
      title,
      amount,
      category,
      type,
      date
    };

    transactions.push(newTransaction);
  }

  saveTransactions();
  renderAll();
  resetForm();
});

function deleteTransaction(id) {
  transactions = transactions.filter(transaction => transaction.id !== id);
  saveTransactions();
  renderAll();

  if (editTransactionId === id) {
    resetForm();
  }
}

function editTransaction(id) {
  const transaction = transactions.find(item => item.id === id);
  if (!transaction) return;

  editTransactionId = id;
  titleInput.value = transaction.title;
  amountInput.value = transaction.amount;
  categoryInput.value = transaction.category;
  typeInput.value = transaction.type;
  dateInput.value = transaction.date;

  formHeading.textContent = "Edit Transaction";
  submitBtn.textContent = "Update Transaction";
  cancelEditBtn.classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

themeToggle.addEventListener("click", function () {
  const isDark = document.body.classList.contains("dark-mode");
  const newTheme = isDark ? "light" : "dark";
  localStorage.setItem("theme", newTheme);
  applyTheme(newTheme);
});

cancelEditBtn.addEventListener("click", resetForm);

searchInput.addEventListener("input", renderTransactions);
filterTypeInput.addEventListener("change", renderTransactions);
filterCategoryInput.addEventListener("change", renderTransactions);

loadTheme();
renderAll();