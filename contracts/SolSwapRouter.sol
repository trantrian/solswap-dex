// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SolSwapRouter
 * @dev Main router contract for SolSwap DEX
 * @notice Handles token swaps, liquidity provision, and price calculations
 */
contract SolSwapRouter is ReentrancyGuard, Ownable {
    
    // ============ State Variables ============
    
    address public factory;
    address public WETH;
    uint256 public constant FEE_DENOMINATOR = 10000;
    uint256 public swapFee = 30; // 0.3%
    
    // ============ Events ============
    
    event Swap(
        address indexed sender,
        address indexed tokenIn,
        address indexed tokenOut,
        uint256 amountIn,
        uint256 amountOut,
        address to
    );
    
    event LiquidityAdded(
        address indexed provider,
        address indexed tokenA,
        address indexed tokenB,
        uint256 amountA,
        uint256 amountB,
        uint256 liquidity
    );
    
    event LiquidityRemoved(
        address indexed provider,
        address indexed tokenA,
        address indexed tokenB,
        uint256 amountA,
        uint256 amountB,
        uint256 liquidity
    );
    
    // ============ Structs ============
    
    struct SwapParams {
        address tokenIn;
        address tokenOut;
        uint256 amountIn;
        uint256 amountOutMin;
        address to;
        uint256 deadline;
    }
    
    // ============ Modifiers ============
    
    modifier ensure(uint256 deadline) {
        require(deadline >= block.timestamp, "SolSwap: EXPIRED");
        _;
    }
    
    // ============ Constructor ============
    
    constructor(address _factory, address _WETH) Ownable(msg.sender) {
        factory = _factory;
        WETH = _WETH;
    }
    
    // ============ Swap Functions ============
    
    /**
     * @notice Swap exact amount of input tokens for output tokens
     * @param params Swap parameters struct
     * @return amountOut The amount of output tokens received
     */
    function swapExactTokensForTokens(
        SwapParams calldata params
    ) external nonReentrant ensure(params.deadline) returns (uint256 amountOut) {
        require(params.amountIn > 0, "SolSwap: INSUFFICIENT_INPUT");
        require(params.tokenIn != params.tokenOut, "SolSwap: IDENTICAL_TOKENS");
        
        // Transfer tokens from sender
        IERC20(params.tokenIn).transferFrom(msg.sender, address(this), params.amountIn);
        
        // Calculate output amount
        amountOut = getAmountOut(params.amountIn, params.tokenIn, params.tokenOut);
        require(amountOut >= params.amountOutMin, "SolSwap: INSUFFICIENT_OUTPUT");
        
        // Transfer output tokens
        IERC20(params.tokenOut).transfer(params.to, amountOut);
        
        emit Swap(
            msg.sender,
            params.tokenIn,
            params.tokenOut,
            params.amountIn,
            amountOut,
            params.to
        );
        
        return amountOut;
    }
    
    /**
     * @notice Swap tokens for exact amount of output tokens
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @param amountOut Desired output amount
     * @param amountInMax Maximum input amount
     * @param to Recipient address
     * @param deadline Transaction deadline
     * @return amountIn The amount of input tokens spent
     */
    function swapTokensForExactTokens(
        address tokenIn,
        address tokenOut,
        uint256 amountOut,
        uint256 amountInMax,
        address to,
        uint256 deadline
    ) external nonReentrant ensure(deadline) returns (uint256 amountIn) {
        require(amountOut > 0, "SolSwap: INSUFFICIENT_OUTPUT");
        
        amountIn = getAmountIn(amountOut, tokenIn, tokenOut);
        require(amountIn <= amountInMax, "SolSwap: EXCESSIVE_INPUT");
        
        IERC20(tokenIn).transferFrom(msg.sender, address(this), amountIn);
        IERC20(tokenOut).transfer(to, amountOut);
        
        emit Swap(msg.sender, tokenIn, tokenOut, amountIn, amountOut, to);
        
        return amountIn;
    }
    
    /**
     * @notice Multi-hop swap through intermediate tokens
     * @param path Array of token addresses defining the swap route
     * @param amountIn Input amount
     * @param amountOutMin Minimum output amount
     * @param to Recipient address
     * @param deadline Transaction deadline
     */
    function swapExactTokensForTokensMultiHop(
        address[] calldata path,
        uint256 amountIn,
        uint256 amountOutMin,
        address to,
        uint256 deadline
    ) external nonReentrant ensure(deadline) returns (uint256[] memory amounts) {
        require(path.length >= 2, "SolSwap: INVALID_PATH");
        
        amounts = new uint256[](path.length);
        amounts[0] = amountIn;
        
        IERC20(path[0]).transferFrom(msg.sender, address(this), amountIn);
        
        for (uint256 i = 0; i < path.length - 1; i++) {
            amounts[i + 1] = getAmountOut(amounts[i], path[i], path[i + 1]);
        }
        
        require(amounts[amounts.length - 1] >= amountOutMin, "SolSwap: INSUFFICIENT_OUTPUT");
        
        IERC20(path[path.length - 1]).transfer(to, amounts[amounts.length - 1]);
        
        return amounts;
    }
    
    // ============ Liquidity Functions ============
    
    /**
     * @notice Add liquidity to a trading pair
     * @param tokenA First token address
     * @param tokenB Second token address
     * @param amountA Amount of token A
     * @param amountB Amount of token B
     * @param deadline Transaction deadline
     */
    function addLiquidity(
        address tokenA,
        address tokenB,
        uint256 amountA,
        uint256 amountB,
        uint256 deadline
    ) external nonReentrant ensure(deadline) returns (uint256 liquidity) {
        require(amountA > 0 && amountB > 0, "SolSwap: INSUFFICIENT_AMOUNTS");
        
        IERC20(tokenA).transferFrom(msg.sender, address(this), amountA);
        IERC20(tokenB).transferFrom(msg.sender, address(this), amountB);
        
        // Calculate LP tokens (simplified - sqrt(amountA * amountB))
        liquidity = sqrt(amountA * amountB);
        
        emit LiquidityAdded(msg.sender, tokenA, tokenB, amountA, amountB, liquidity);
        
        return liquidity;
    }
    
    /**
     * @notice Remove liquidity from a trading pair
     * @param tokenA First token address
     * @param tokenB Second token address
     * @param liquidity Amount of LP tokens to burn
     * @param deadline Transaction deadline
     */
    function removeLiquidity(
        address tokenA,
        address tokenB,
        uint256 liquidity,
        uint256 amountAMin,
        uint256 amountBMin,
        uint256 deadline
    ) external nonReentrant ensure(deadline) returns (uint256 amountA, uint256 amountB) {
        require(liquidity > 0, "SolSwap: INSUFFICIENT_LIQUIDITY");
        
        // Calculate token amounts (simplified)
        amountA = liquidity;
        amountB = liquidity;
        
        require(amountA >= amountAMin, "SolSwap: INSUFFICIENT_A_AMOUNT");
        require(amountB >= amountBMin, "SolSwap: INSUFFICIENT_B_AMOUNT");
        
        IERC20(tokenA).transfer(msg.sender, amountA);
        IERC20(tokenB).transfer(msg.sender, amountB);
        
        emit LiquidityRemoved(msg.sender, tokenA, tokenB, amountA, amountB, liquidity);
        
        return (amountA, amountB);
    }
    
    // ============ View Functions ============
    
    /**
     * @notice Calculate output amount for a given input
     * @param amountIn Input amount
     * @param tokenIn Input token address
     * @param tokenOut Output token address
     * @return amountOut Expected output amount
     */
    function getAmountOut(
        uint256 amountIn,
        address tokenIn,
        address tokenOut
    ) public view returns (uint256 amountOut) {
        require(amountIn > 0, "SolSwap: INSUFFICIENT_INPUT");
        
        // Apply fee
        uint256 amountInWithFee = amountIn * (FEE_DENOMINATOR - swapFee);
        
        // Constant product formula: x * y = k
        uint256 reserveIn = IERC20(tokenIn).balanceOf(address(this));
        uint256 reserveOut = IERC20(tokenOut).balanceOf(address(this));
        
        require(reserveIn > 0 && reserveOut > 0, "SolSwap: INSUFFICIENT_LIQUIDITY");
        
        amountOut = (amountInWithFee * reserveOut) / (reserveIn * FEE_DENOMINATOR + amountInWithFee);
        
        return amountOut;
    }
    
    /**
     * @notice Calculate input amount for a desired output
     */
    function getAmountIn(
        uint256 amountOut,
        address tokenIn,
        address tokenOut
    ) public view returns (uint256 amountIn) {
        require(amountOut > 0, "SolSwap: INSUFFICIENT_OUTPUT");
        
        uint256 reserveIn = IERC20(tokenIn).balanceOf(address(this));
        uint256 reserveOut = IERC20(tokenOut).balanceOf(address(this));
        
        require(reserveIn > 0 && reserveOut > 0, "SolSwap: INSUFFICIENT_LIQUIDITY");
        require(amountOut < reserveOut, "SolSwap: EXCESSIVE_OUTPUT");
        
        amountIn = (reserveIn * amountOut * FEE_DENOMINATOR) / ((reserveOut - amountOut) * (FEE_DENOMINATOR - swapFee)) + 1;
        
        return amountIn;
    }
    
    /**
     * @notice Get price quote without fees
     */
    function quote(
        uint256 amountA,
        uint256 reserveA,
        uint256 reserveB
    ) public pure returns (uint256 amountB) {
        require(amountA > 0, "SolSwap: INSUFFICIENT_AMOUNT");
        require(reserveA > 0 && reserveB > 0, "SolSwap: INSUFFICIENT_LIQUIDITY");
        amountB = (amountA * reserveB) / reserveA;
    }
    
    // ============ Admin Functions ============
    
    function setSwapFee(uint256 _swapFee) external onlyOwner {
        require(_swapFee <= 100, "SolSwap: FEE_TOO_HIGH"); // Max 1%
        swapFee = _swapFee;
    }
    
    // ============ Internal Functions ============
    
    function sqrt(uint256 y) internal pure returns (uint256 z) {
        if (y > 3) {
            z = y;
            uint256 x = y / 2 + 1;
            while (x < z) {
                z = x;
                x = (y / x + x) / 2;
            }
        } else if (y != 0) {
            z = 1;
        }
    }
    
    // ============ Receive ETH ============
    
    receive() external payable {}
}
