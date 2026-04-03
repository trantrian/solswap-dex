# ⚡ SolSwap DEX

<div align="center">

![SolSwap DEX](https://img.shields.io/badge/SolSwap-DEX-00f5d4?style=for-the-badge&logo=ethereum&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-7b2ff7?style=for-the-badge)
![Status](https://img.shields.io/badge/status-Active-22c55e?style=for-the-badge)

**A decentralized exchange interface for swapping ERC-20 tokens with low fees and instant settlement.**

[Live Demo](#) · [Documentation](#) · [Report Bug](../../issues) · [Request Feature](../../issues)

</div>

---

## 🌟 Features

- 🔄 **Token Swap** — Instant token swaps with real-time price calculation
- 💧 **Liquidity Pools** — View and manage liquidity positions with APR tracking
- 📊 **Price Charts** — Interactive price charts with multiple timeframes (1H, 1D, 1W, 1M, 1Y)
- 📋 **Transaction History** — Complete swap and liquidity operation history
- 👛 **Wallet Integration** — MetaMask and WalletConnect support
- ⚙️ **Advanced Settings** — Configurable slippage tolerance, deadline, and expert mode
- 🎨 **Premium UI** — Dark theme with glassmorphism design and smooth animations
- 📱 **Fully Responsive** — Optimized for desktop, tablet, and mobile

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| HTML5 | Structure & Semantics |
| CSS3 | Styling, Animations, Glassmorphism |
| JavaScript (ES6+) | Application Logic |
| Canvas API | Price & Volume Charts |
| Ethers.js | Blockchain Interaction |
| Web3 | Wallet Connection |

## 🏗️ Architecture

```
solswap-dex/
├── index.html          # Main application
├── style.css           # Design system & styles
├── app.js              # Core application logic
├── contracts/          # Solidity smart contracts
│   ├── SolSwapRouter.sol
│   ├── SolSwapFactory.sol
│   └── SolSwapPair.sol
└── README.md
```

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/trantrian/solswap-dex.git

# Open in browser
cd solswap-dex
open index.html
```

No build tools required! Pure HTML/CSS/JS.

## 📸 Screenshots

### Swap Interface
The main swap interface supports real-time price calculation, slippage settings, and multi-token selection.

### Liquidity Pools
View all available pools with TVL, volume, and APR metrics.

### Price Charts
Interactive charts with gradient fills and volume bars.

## 🔧 Smart Contracts

The DEX is powered by a set of core smart contracts:

- **SolSwapRouter** — Handles swap routing and multi-hop trades
- **SolSwapFactory** — Creates and manages trading pairs
- **SolSwapPair** — Individual pair contract with AMM logic

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

<div align="center">

**Built with ❤️ by [trantrian](https://github.com/trantrian)**

</div>
