const STORAGE_KEY = 'pf_transactions_v1';
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

const $ = (s) => document.querySelector(s);
const formatBRL = (n) => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const balanceEl = $('#balance');
const incomeEl = $('#income');
const expensesEl = $('#expenses');
const txListEl = $('#txList');
const form = $('#txForm');
const descInput = $('#desc');
const amountInput = $('#amount');
const categoryInput = $('#category');
const filterCat = $('#filterCat');
const categoryTotalsEl = $('#categoryTotals');
const resetBtn = $('#resetBtn');
const exportBtn = $('#exportBtn');
const addSampleBtn = $('#addSample');

function calcTotals(list) {
  const income = list.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
  const expenses = list.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0);
  const balance = income + expenses;
  return { income, expenses, balance };
}

function renderOverview(list) {
  const { income, expenses, balance } = calcTotals(list);
  balanceEl.textContent = formatBRL(balance);
  incomeEl.textContent = formatBRL(income);
  expensesEl.textContent = formatBRL(Math.abs(expenses));
  balanceEl.className = 'amount ' + (balance >= 0 ? 'positive' : 'negative');
}

function renderTxList(list) {
  txListEl.innerHTML = '';
  if (list.length === 0) {
    txListEl.innerHTML = '<p style="color:#777">Nenhuma transação.</p>';
    categoryTotalsEl.textContent = 'Nenhuma transação';
    return;
  }

  list.forEach(tx => {
    const div = document.createElement('div');
    div.className = 'tx ' + (tx.amount >= 0 ? 'positive' : 'negative');
    div.innerHTML = `
      <div>
        <strong>${tx.description}</strong><br>
        <small>${tx.category} • ${new Date(tx.date).toLocaleDateString()}</small>
      </div>
      <div>
        <span>${formatBRL(tx.amount)}</span>
        <button class="delete">✕</button>
      </div>
    `;
    div.querySelector('.delete').addEventListener('click', () => removeTransaction(tx.id));
    txListEl.appendChild(div);
  });

  computeCategoryTotals(list);
}

function computeCategoryTotals(list) {
  const totals = {};
  list.forEach(t => totals[t.category] = (totals[t.category] || 0) + t.amount);
  const html = Object.entries(totals)
    .map(([cat, val]) => `${cat}: ${formatBRL(val)}`)
    .join(' • ');

  categoryTotalsEl.textContent = html || 'Nenhuma transação';
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function addTransaction({ description, amount, category }) {
  const tx = {
    id: Date.now().toString(),
    description,
    amount: Number(amount),
    category,
    date: new Date().toISOString()
  };
  transactions.unshift(tx);
  save();
  refreshUI();
}

function removeTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  save();
  refreshUI();
}

function resetAll() {
  if (!confirm('Apagar todos os dados?')) return;
  transactions = [];
  save();
  refreshUI();
}

function exportCSV() {
  if (transactions.length === 0) {
    alert('Nenhuma transação para exportar.');
    return;
  }
  const header = ['id','description','amount','category','date'];
  const rows = transactions.map(t => [t.id, t.description, t.amount, t.category, t.date]);
  const csv = [header, ...rows].map(r => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'transacoes.csv';
  a.click();
}

function refreshUI() {
  const cat = filterCat.value;
  const list = cat === 'Todas' ? transactions : transactions.filter(t => t.category === cat);
  renderOverview(list);
  renderTxList(list);
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const desc = descInput.value.trim();
  const amount = parseFloat(amountInput.value);
  const category = categoryInput.value;
  if (!desc || isNaN(amount)) {
    alert('Preencha todos os campos corretamente.');
    return;
  }
  addTransaction({ description: desc, amount, category });
  form.reset();
});

filterCat.addEventListener('change', refreshUI);
resetBtn.addEventListener('click', resetAll);
exportBtn.addEventListener('click', exportCSV);

addSampleBtn.addEventListener('click', () => {
  const exemplos = [
    { description: 'Salário', amount: 3500, category: 'Salário' },
    { description: 'Supermercado', amount: -200, category: 'Alimentação' },
    { description: 'Uber', amount: -30, category: 'Transporte' },
    { description: 'Cinema', amount: -50, category: 'Lazer' },
  ];

  exemplos.forEach(tx => addTransaction(tx));
  alert('Exemplos adicionados com sucesso!');
});

// Inicializa a interface
refreshUI();
