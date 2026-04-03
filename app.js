/* ============================================
   SolSwap DEX - Application Logic
   ============================================ */

// ---- Token Data ----
const TOKENS = [
    { symbol: 'ETH', name: 'Ethereum', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/info/logo.png', price: 3245.12, balance: 1245.67, decimals: 18 },
    { symbol: 'USDT', name: 'Tether USD', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png', price: 1.00, balance: 5230.00, decimals: 6 },
    { symbol: 'USDC', name: 'USD Coin', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png', price: 1.00, balance: 3150.50, decimals: 6 },
    { symbol: 'WBTC', name: 'Wrapped Bitcoin', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599/logo.png', price: 68542.30, balance: 0.0452, decimals: 8 },
    { symbol: 'DAI', name: 'Dai Stablecoin', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x6B175474E89094C44Da98b954EedeAC495271d0F/logo.png', price: 1.00, balance: 1820.00, decimals: 18 },
    { symbol: 'LINK', name: 'Chainlink', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x514910771AF9Ca656af840dff83E8264EcF986CA/logo.png', price: 14.23, balance: 250.00, decimals: 18 },
    { symbol: 'UNI', name: 'Uniswap', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984/logo.png', price: 7.82, balance: 180.00, decimals: 18 },
    { symbol: 'AAVE', name: 'Aave', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9/logo.png', price: 92.45, balance: 12.50, decimals: 18 },
    { symbol: 'MKR', name: 'Maker', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2/logo.png', price: 1523.00, balance: 0.85, decimals: 18 },
    { symbol: 'SNX', name: 'Synthetix', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xC011a73ee8576Fb46F5E1c5751cA3B9Fe0af2a6F/logo.png', price: 2.15, balance: 500.00, decimals: 18 },
    { symbol: 'COMP', name: 'Compound', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xc00e94Cb662C3520282E6f5717214004A7f26888/logo.png', price: 48.90, balance: 24.00, decimals: 18 },
    { symbol: 'CRV', name: 'Curve DAO', icon: 'https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xD533a949740bb3306d119CC777fa900bA034cd52/logo.png', price: 0.58, balance: 3200.00, decimals: 18 },
];

// ---- State ----
let state = {
    fromToken: TOKENS[0],
    toToken: TOKENS[1],
    fromAmount: '',
    toAmount: '',
    slippage: 0.5,
    deadline: 30,
    expertMode: false,
    walletConnected: false,
    walletAddress: '',
    currentTab: 'swap',
    selectingFor: null, // 'from' or 'to'
};

// ---- DOM Elements ----
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ---- Initialize ----
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    initSwap();
    initModals();
    initSettings();
    initTrendingTokens();
    initPools();
    initHistory();
    initCharts();
    animateStats();
});

// ---- Tab Navigation ----
function initTabs() {
    $$('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = link.dataset.tab;
            state.currentTab = tab;

            $$('.nav-link').forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            $$('.tab-content').forEach(t => t.classList.remove('active'));
            $(`#tab-${tab}`).classList.add('active');
        });
    });
}

// ---- Swap Logic ----
function initSwap() {
    const fromInput = $('#fromAmount');
    const swapDir = $('#swapDirection');
    const swapBtn = $('#swapBtn');
    const connectBtn = $('#connectWallet');

    // From amount input
    fromInput.addEventListener('input', () => {
        state.fromAmount = fromInput.value;
        calculateSwap();
        updateSwapButton();
    });

    // Quick amount buttons
    $$('.quick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const percent = parseInt(btn.dataset.percent);
            const maxAmount = state.fromToken.balance;
            const amount = (maxAmount * percent / 100).toFixed(6);
            fromInput.value = amount;
            state.fromAmount = amount;
            calculateSwap();
            updateSwapButton();
        });
    });

    // Swap direction
    swapDir.addEventListener('click', () => {
        const temp = state.fromToken;
        state.fromToken = state.toToken;
        state.toToken = temp;
        updateTokenDisplay();
        if (state.fromAmount) {
            calculateSwap();
        }
    });

    // Swap button
    swapBtn.addEventListener('click', () => {
        if (!state.walletConnected) {
            simulateWalletConnect();
            return;
        }
        if (state.fromAmount && parseFloat(state.fromAmount) > 0) {
            executeSwap();
        }
    });

    // Connect wallet
    connectBtn.addEventListener('click', simulateWalletConnect);

    // Token selectors
    $('#fromTokenBtn').addEventListener('click', () => {
        state.selectingFor = 'from';
        openTokenModal();
    });

    $('#toTokenBtn').addEventListener('click', () => {
        state.selectingFor = 'to';
        openTokenModal();
    });

    // Refresh
    $('#refreshBtn').addEventListener('click', () => {
        randomizePrices();
        if (state.fromAmount) calculateSwap();
        showToast('Prices refreshed', 'info');
    });

    updateTokenDisplay();
}

function calculateSwap() {
    if (!state.fromAmount || parseFloat(state.fromAmount) <= 0) {
        $('#toAmount').value = '';
        $('#fromUsd').textContent = '~$0.00';
        $('#toUsd').textContent = '~$0.00';
        $('#priceInfo').style.display = 'none';
        return;
    }

    const fromValue = parseFloat(state.fromAmount);
    const rate = state.fromToken.price / state.toToken.price;
    const fee = 0.003; // 0.3% fee
    const toValue = fromValue * rate * (1 - fee);
    const priceImpact = (fromValue * state.fromToken.price / 1000000) * 100; // Simulated

    state.toAmount = toValue.toFixed(6);
    $('#toAmount').value = state.toAmount;

    const fromUsd = fromValue * state.fromToken.price;
    const toUsd = toValue * state.toToken.price;
    $('#fromUsd').textContent = `~$${formatNumber(fromUsd, 2)}`;
    $('#toUsd').textContent = `~$${formatNumber(toUsd, 2)}`;

    // Show price info
    const priceInfo = $('#priceInfo');
    priceInfo.style.display = 'block';
    $('#exchangeRate').textContent = `1 ${state.fromToken.symbol} = ${formatNumber(rate, 4)} ${state.toToken.symbol}`;

    const impact = Math.min(priceImpact, 5).toFixed(2);
    const impactEl = $('#priceImpact');
    impactEl.textContent = impact < 0.01 ? '<0.01%' : `${impact}%`;
    impactEl.className = impact < 1 ? 'text-green' : impact < 3 ? 'text-orange' : 'text-red';

    const minReceived = toValue * (1 - state.slippage / 100);
    $('#minReceived').textContent = `${formatNumber(minReceived, 4)} ${state.toToken.symbol}`;

    const gasFee = (3 + Math.random() * 8).toFixed(2);
    $('#networkFee').textContent = `~$${gasFee}`;
    $('#route').textContent = `${state.fromToken.symbol} → ${state.toToken.symbol}`;
}

function updateSwapButton() {
    const btn = $('#swapBtn');
    const amount = parseFloat(state.fromAmount);

    if (!state.walletConnected) {
        btn.innerHTML = '<span>Connect Wallet</span>';
        btn.classList.add('active');
        btn.disabled = false;
    } else if (!state.fromAmount || amount <= 0) {
        btn.innerHTML = '<span>Enter an amount</span>';
        btn.classList.remove('active');
        btn.disabled = true;
    } else if (amount > state.fromToken.balance) {
        btn.innerHTML = `<span>Insufficient ${state.fromToken.symbol} balance</span>`;
        btn.classList.remove('active');
        btn.disabled = true;
    } else {
        btn.innerHTML = '<span>Swap</span>';
        btn.classList.add('active');
        btn.disabled = false;
    }
}

function updateTokenDisplay() {
    // From token
    const fromBtn = $('#fromTokenBtn');
    fromBtn.querySelector('.token-icon').src = state.fromToken.icon;
    fromBtn.querySelector('.token-icon').alt = state.fromToken.symbol;
    fromBtn.querySelector('.token-symbol').textContent = state.fromToken.symbol;
    $('#fromBalance').textContent = formatNumber(state.fromToken.balance, 4);

    // To token
    const toBtn = $('#toTokenBtn');
    toBtn.querySelector('.token-icon').src = state.toToken.icon;
    toBtn.querySelector('.token-icon').alt = state.toToken.symbol;
    toBtn.querySelector('.token-symbol').textContent = state.toToken.symbol;
    $('#toBalance').textContent = formatNumber(state.toToken.balance, 4);

    updateSwapButton();
}

function executeSwap() {
    const btn = $('#swapBtn');
    btn.classList.add('loading');
    btn.innerHTML = '<span>Swapping...</span>';

    setTimeout(() => {
        // Update balances
        state.fromToken.balance -= parseFloat(state.fromAmount);
        state.toToken.balance += parseFloat(state.toAmount);

        // Reset
        $('#fromAmount').value = '';
        $('#toAmount').value = '';
        state.fromAmount = '';
        state.toAmount = '';
        $('#priceInfo').style.display = 'none';
        $('#fromUsd').textContent = '~$0.00';
        $('#toUsd').textContent = '~$0.00';

        btn.classList.remove('loading');
        updateTokenDisplay();
        updateSwapButton();

        showToast('Swap executed successfully! ✅', 'success');

        // Add to history
        addHistoryItem({
            type: 'swap',
            from: state.fromToken.symbol,
            to: state.toToken.symbol,
            amount: `${state.fromAmount} ${state.fromToken.symbol}`,
            value: `$${formatNumber(parseFloat(state.fromAmount) * state.fromToken.price, 2)}`,
        });
    }, 2000);
}

function simulateWalletConnect() {
    const btn = $('#connectWallet');
    btn.innerHTML = '<span>Connecting...</span>';

    setTimeout(() => {
        state.walletConnected = true;
        state.walletAddress = '0x' + Math.random().toString(16).substr(2, 8) + '...' + Math.random().toString(16).substr(2, 4);

        btn.classList.add('connected');
        btn.innerHTML = `<span>${state.walletAddress}</span>`;

        updateSwapButton();
        showToast('Wallet connected successfully!', 'success');
    }, 1500);
}

// ---- Token Modal ----
function initModals() {
    const tokenModal = $('#tokenModal');
    const closeModal = $('#closeModal');
    const tokenSearch = $('#tokenSearch');

    closeModal.addEventListener('click', () => {
        tokenModal.classList.remove('active');
    });

    tokenModal.addEventListener('click', (e) => {
        if (e.target === tokenModal) tokenModal.classList.remove('active');
    });

    tokenSearch.addEventListener('input', () => {
        const query = tokenSearch.value.toLowerCase();
        renderTokenList(query);
    });

    // Render popular chips
    const popularTokens = TOKENS.slice(0, 6);
    const chipsContainer = $('#popularChips');
    popularTokens.forEach(token => {
        const chip = document.createElement('div');
        chip.className = 'chip';
        chip.innerHTML = `<img src="${token.icon}" alt="${token.symbol}"><span>${token.symbol}</span>`;
        chip.addEventListener('click', () => selectToken(token));
        chipsContainer.appendChild(chip);
    });
}

function openTokenModal() {
    renderTokenList('');
    $('#tokenSearch').value = '';
    $('#tokenModal').classList.add('active');
}

function renderTokenList(query) {
    const container = $('#tokenList');
    container.innerHTML = '';

    const filtered = TOKENS.filter(t =>
        t.symbol.toLowerCase().includes(query) ||
        t.name.toLowerCase().includes(query)
    );

    filtered.forEach(token => {
        const item = document.createElement('div');
        item.className = 'modal-token-item';
        item.innerHTML = `
            <img src="${token.icon}" alt="${token.symbol}">
            <div class="modal-token-info">
                <div class="modal-token-name">${token.symbol}</div>
                <div class="modal-token-fullname">${token.name}</div>
            </div>
            <div class="modal-token-balance">${formatNumber(token.balance, 4)}</div>
        `;
        item.addEventListener('click', () => selectToken(token));
        container.appendChild(item);
    });
}

function selectToken(token) {
    if (state.selectingFor === 'from') {
        if (token.symbol === state.toToken.symbol) {
            state.toToken = state.fromToken;
        }
        state.fromToken = token;
    } else {
        if (token.symbol === state.fromToken.symbol) {
            state.fromToken = state.toToken;
        }
        state.toToken = token;
    }

    updateTokenDisplay();
    if (state.fromAmount) calculateSwap();
    $('#tokenModal').classList.remove('active');
}

// ---- Settings ----
function initSettings() {
    const settingsModal = $('#settingsModal');

    $('#settingsBtn').addEventListener('click', () => {
        settingsModal.classList.add('active');
    });

    $('#closeSettings').addEventListener('click', () => {
        settingsModal.classList.remove('active');
    });

    settingsModal.addEventListener('click', (e) => {
        if (e.target === settingsModal) settingsModal.classList.remove('active');
    });

    // Slippage buttons
    $$('.slip-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            $$('.slip-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            state.slippage = parseFloat(btn.dataset.slip);
            $('#customSlippage').value = '';
            if (state.fromAmount) calculateSwap();
        });
    });

    // Custom slippage
    $('#customSlippage').addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!isNaN(val) && val > 0) {
            $$('.slip-btn').forEach(b => b.classList.remove('active'));
            state.slippage = val;
            if (state.fromAmount) calculateSwap();
        }
    });

    // Deadline
    $('#deadline').addEventListener('input', (e) => {
        state.deadline = parseInt(e.target.value) || 30;
    });

    // Expert mode
    $('#expertMode').addEventListener('change', (e) => {
        state.expertMode = e.target.checked;
    });
}

// ---- Trending Tokens ----
function initTrendingTokens() {
    const container = $('#trendingTokens');
    const trending = TOKENS.slice(2, 8);

    trending.forEach(token => {
        const change = (Math.random() * 20 - 10).toFixed(2);
        const isPositive = change >= 0;

        const item = document.createElement('div');
        item.className = 'trending-token';
        item.innerHTML = `
            <img src="${token.icon}" alt="${token.symbol}">
            <div class="trending-info">
                <div class="trending-name">${token.name}</div>
                <div class="trending-symbol">${token.symbol}</div>
            </div>
            <div class="trending-price">
                <div class="trending-price-value">$${formatNumber(token.price, 2)}</div>
                <div class="trending-change ${isPositive ? 'positive' : 'negative'}">${isPositive ? '+' : ''}${change}%</div>
            </div>
        `;
        item.addEventListener('click', () => {
            state.selectingFor = 'to';
            selectToken(token);
            // Switch to swap tab
            $$('.nav-link').forEach(l => l.classList.remove('active'));
            $$('.nav-link')[0].classList.add('active');
            $$('.tab-content').forEach(t => t.classList.remove('active'));
            $('#tab-swap').classList.add('active');
        });
        container.appendChild(item);
    });
}

// ---- Pools ----
function initPools() {
    const container = $('#poolList');
    const pools = [
        { token0: TOKENS[0], token1: TOKENS[1], fee: '0.3%', tvl: 245000000, volume: 82000000, apr: 12.4 },
        { token0: TOKENS[0], token1: TOKENS[2], fee: '0.05%', tvl: 189000000, volume: 65000000, apr: 8.7 },
        { token0: TOKENS[3], token1: TOKENS[0], fee: '0.3%', tvl: 156000000, volume: 34000000, apr: 6.2 },
        { token0: TOKENS[5], token1: TOKENS[0], fee: '1%', tvl: 42000000, volume: 8500000, apr: 18.9 },
        { token0: TOKENS[6], token1: TOKENS[0], fee: '0.3%', tvl: 38000000, volume: 12000000, apr: 15.3 },
        { token0: TOKENS[1], token1: TOKENS[4], fee: '0.01%', tvl: 320000000, volume: 95000000, apr: 3.1 },
    ];

    pools.forEach(pool => {
        const item = document.createElement('div');
        item.className = 'pool-item';
        item.innerHTML = `
            <div class="pool-pair">
                <div class="pool-icons">
                    <img src="${pool.token0.icon}" alt="${pool.token0.symbol}">
                    <img src="${pool.token1.icon}" alt="${pool.token1.symbol}">
                </div>
                <span class="pool-pair-name">${pool.token0.symbol}/${pool.token1.symbol}</span>
                <span class="pool-pair-fee">${pool.fee}</span>
            </div>
            <div>
                <div class="pool-stat-label">TVL</div>
                <div class="pool-stat-value">$${formatCompact(pool.tvl)}</div>
            </div>
            <div>
                <div class="pool-stat-label">Volume 24h</div>
                <div class="pool-stat-value">$${formatCompact(pool.volume)}</div>
            </div>
            <div>
                <div class="pool-stat-label">APR</div>
                <div class="pool-stat-value" style="color: var(--accent-green)">${pool.apr}%</div>
            </div>
        `;
        container.appendChild(item);
    });
}

// ---- History ----
function initHistory() {
    const container = $('#historyList');
    const history = [
        { type: 'swap', action: 'Swapped 2.5 ETH → 8,112.80 USDT', time: '2 minutes ago', value: '$8,112.80', status: 'confirmed' },
        { type: 'swap', action: 'Swapped 1,000 USDC → 0.308 ETH', time: '1 hour ago', value: '$1,000.00', status: 'confirmed' },
        { type: 'add', action: 'Added ETH/USDT liquidity', time: '3 hours ago', value: '$5,420.00', status: 'confirmed' },
        { type: 'swap', action: 'Swapped 500 DAI → 35.1 LINK', time: '5 hours ago', value: '$500.00', status: 'confirmed' },
        { type: 'remove', action: 'Removed LINK/ETH liquidity', time: '1 day ago', value: '$2,150.00', status: 'confirmed' },
        { type: 'swap', action: 'Swapped 0.5 WBTC → 10.25 ETH', time: '2 days ago', value: '$34,271.15', status: 'confirmed' },
    ];

    const icons = { swap: '🔄', add: '➕', remove: '➖' };

    history.forEach(item => {
        const el = document.createElement('div');
        el.className = 'history-item';
        el.innerHTML = `
            <div class="history-icon ${item.type}">${icons[item.type]}</div>
            <div class="history-details">
                <div class="history-action">${item.action}</div>
                <div class="history-time">${item.time}</div>
            </div>
            <div class="history-amount">
                <div class="history-amount-value">${item.value}</div>
            </div>
            <span class="history-status ${item.status}">${item.status}</span>
        `;
        container.appendChild(el);
    });
}

function addHistoryItem(data) {
    // This would add new items to history in a real app
}

// ---- Charts ----
function initCharts() {
    const priceCanvas = $('#priceChart');
    const volumeCanvas = $('#volumeChart');

    if (!priceCanvas || !volumeCanvas) return;

    drawPriceChart(priceCanvas);
    drawVolumeChart(volumeCanvas);

    // Timeframe buttons
    $$('.tf-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            $$('.tf-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            drawPriceChart(priceCanvas);
            drawVolumeChart(volumeCanvas);

            // Animate price change
            const newPrice = 3200 + Math.random() * 200;
            const change = ((newPrice - 3245.12) / 3245.12 * 100).toFixed(2);
            $('#chartPrice').textContent = `$${formatNumber(newPrice, 2)}`;
            const changeEl = $('#chartChange');
            changeEl.textContent = `${change >= 0 ? '+' : ''}${change}%`;
            changeEl.className = `chart-change ${change >= 0 ? 'positive' : 'negative'}`;
        });
    });
}

function drawPriceChart(canvas) {
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width - 40;
    canvas.height = rect.height - 40;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    // Generate price data
    const points = 80;
    const data = [];
    let price = 3100;
    for (let i = 0; i < points; i++) {
        price += (Math.random() - 0.47) * 30;
        price = Math.max(3000, Math.min(3400, price));
        data.push(price);
    }

    const minPrice = Math.min(...data) - 20;
    const maxPrice = Math.max(...data) + 20;

    // Draw grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        const y = h * i / 4;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }

    // Draw gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, 'rgba(0, 245, 212, 0.15)');
    gradient.addColorStop(1, 'rgba(0, 245, 212, 0)');

    ctx.beginPath();
    ctx.moveTo(0, h);
    data.forEach((p, i) => {
        const x = (i / (points - 1)) * w;
        const y = h - ((p - minPrice) / (maxPrice - minPrice)) * h;
        if (i === 0) ctx.lineTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    const lineGradient = ctx.createLinearGradient(0, 0, w, 0);
    lineGradient.addColorStop(0, '#00f5d4');
    lineGradient.addColorStop(1, '#7b2ff7');

    ctx.beginPath();
    data.forEach((p, i) => {
        const x = (i / (points - 1)) * w;
        const y = h - ((p - minPrice) / (maxPrice - minPrice)) * h;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = lineGradient;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Draw dot at end
    const lastX = w;
    const lastY = h - ((data[data.length - 1] - minPrice) / (maxPrice - minPrice)) * h;
    ctx.beginPath();
    ctx.arc(lastX, lastY, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#00f5d4';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lastX, lastY, 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 245, 212, 0.2)';
    ctx.fill();
}

function drawVolumeChart(canvas) {
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width - 40;
    canvas.height = rect.height - 32;

    const w = canvas.width;
    const h = canvas.height;

    ctx.clearRect(0, 0, w, h);

    const bars = 40;
    const barWidth = (w / bars) * 0.7;
    const gap = (w / bars) * 0.3;

    for (let i = 0; i < bars; i++) {
        const volume = Math.random();
        const barHeight = volume * h * 0.9;
        const x = i * (barWidth + gap);
        const y = h - barHeight;

        const gradient = ctx.createLinearGradient(x, y, x, h);
        gradient.addColorStop(0, `rgba(0, 245, 212, ${0.3 + volume * 0.5})`);
        gradient.addColorStop(1, 'rgba(0, 245, 212, 0.05)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
    }
}

// ---- Stats Animation ----
function animateStats() {
    animateValue($('#tvl'), '$2.84B');
    animateValue($('#volume'), '$847.2M');
    animateValue($('#fees'), '$2.54M');
    animateValue($('#pairs'), '1,247');

    // Periodically update stats
    setInterval(() => {
        const tvl = 2.5 + Math.random() * 0.8;
        const vol = 700 + Math.random() * 300;
        const fees = vol * 0.003;
        $('#tvl').textContent = `$${tvl.toFixed(2)}B`;
        $('#volume').textContent = `$${vol.toFixed(1)}M`;
        $('#fees').textContent = `$${fees.toFixed(2)}M`;
    }, 10000);
}

function animateValue(el, target) {
    el.style.opacity = '0';
    el.style.transform = 'translateY(5px)';
    setTimeout(() => {
        el.textContent = target;
        el.style.transition = 'all 0.5s ease';
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
    }, 300 + Math.random() * 500);
}

// ---- Utility ----
function formatNumber(num, decimals = 2) {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    }).format(num);
}

function formatCompact(num) {
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(1) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(1) + 'K';
    return num.toFixed(2);
}

function randomizePrices() {
    TOKENS.forEach(token => {
        const change = 1 + (Math.random() - 0.5) * 0.02;
        token.price *= change;
    });
}

function showToast(message, type = 'info') {
    const container = $('#toastContainer');
    const icons = { success: '✅', error: '❌', info: 'ℹ️' };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'toastOut 0.4s ease forwards';
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}
