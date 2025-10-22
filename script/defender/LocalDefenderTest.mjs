import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

class LocalDefenderSimulator {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.isRunning = false;
  }

  // 模拟 Defender Action 的 handler 函数
  async handler(event) {
    try {
      console.log("Local Defender Action triggered:", event);
      
      // Check current balance and threshold
      const [balance, threshold] = await Promise.all([
        this.bank.getBalance(),
        this.bank.threshold()
      ]);
      
      console.log("Current balance:", ethers.formatEther(balance), "ETH");
      console.log("Threshold:", ethers.formatEther(threshold), "ETH");
      
      // Check if automation should trigger
      if (balance < threshold) {
        console.log("Balance below threshold, skipping autoTransfer");
        return { 
          success: false, 
          reason: "Balance below threshold",
          balance: balance.toString(),
          threshold: threshold.toString()
        };
      }
      
      // Execute autoTransfer
      console.log("Executing autoTransfer...");
      const tx = await this.bank.autoTransfer();
      console.log("Transaction sent:", tx.hash);
      
      // Wait for confirmation
      const receipt = await tx.wait();
      console.log("Transaction confirmed in block:", receipt.blockNumber);
      
      // Get updated stats
      const stats = await this.bank.getStats();
      console.log("Updated stats:", {
        balance: ethers.formatEther(stats.balance),
        totalDeposits: ethers.formatEther(stats.totalDeposits),
        totalTransfers: ethers.formatEther(stats.totalTransfers),
        threshold: ethers.formatEther(stats.threshold)
      });
      
      return { 
        success: true, 
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString(),
        stats: {
          balance: stats.balance.toString(),
          totalDeposits: stats.totalDeposits.toString(),
          totalTransfers: stats.totalTransfers.toString(),
          threshold: stats.threshold.toString()
        }
      };
      
    } catch (error) {
      console.error("Error in Local Defender Action:", error);
      return { 
        success: false, 
        error: error.message,
        stack: error.stack
      };
    }
  }

  // 监听 Bank 合约的 Deposit 事件
  async startMonitoring() {
    console.log("Starting local Defender monitoring...");
    console.log("Bank contract address:", await this.bank.getAddress());
    
    this.isRunning = true;
    
    // 监听 Deposit 事件
    this.bank.on("Deposit", async (depositor, amount, newBalance) => {
      console.log("\n=== Deposit Event Detected ===");
      console.log("Depositor:", depositor);
      console.log("Amount:", ethers.formatEther(amount), "ETH");
      console.log("New Balance:", ethers.formatEther(newBalance), "ETH");
      
      // 模拟 Defender 触发 Action
      const result = await this.handler({
        type: "Deposit",
        depositor,
        amount: amount.toString(),
        newBalance: newBalance.toString(),
        timestamp: new Date().toISOString()
      });
      
      console.log("Action result:", result);
      console.log("===============================\n");
    });
    
    console.log("Monitoring started. Waiting for deposit events...");
    console.log("Press Ctrl+C to stop monitoring");
  }

  // 停止监控
  stopMonitoring() {
    this.isRunning = false;
    this.bank.removeAllListeners();
    console.log("Monitoring stopped");
  }

  // 手动触发 Action
  async triggerAction() {
    console.log("Manually triggering Defender Action...");
    const result = await this.handler({
      type: "Manual",
      timestamp: new Date().toISOString()
    });
    console.log("Manual trigger result:", result);
    return result;
  }

  // 获取合约状态
  async getContractStatus() {
    const [balance, threshold, stats] = await Promise.all([
      this.bank.getBalance(),
      this.bank.threshold(),
      this.bank.getStats()
    ]);
    
    return {
      balance: ethers.formatEther(balance),
      threshold: ethers.formatEther(threshold),
      shouldTrigger: balance >= threshold,
      stats: {
        balance: ethers.formatEther(stats.balance),
        totalDeposits: ethers.formatEther(stats.totalDeposits),
        totalTransfers: ethers.formatEther(stats.totalTransfers),
        threshold: ethers.formatEther(stats.threshold)
      }
    };
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  const command = args[0] || "monitor";
  
  // 配置
  const RPC_URL = process.env.RPC_URL || "http://localhost:8545";
  const PRIVATE_KEY = process.env.PRIVATE_KEY;
  const BANK_ADDRESS = process.env.BANK_ADDRESS;
  
  if (!PRIVATE_KEY || !BANK_ADDRESS) {
    console.error("Please set PRIVATE_KEY and BANK_ADDRESS environment variables");
    process.exit(1);
  }
  
  const simulator = new LocalDefenderSimulator(RPC_URL, PRIVATE_KEY, BANK_ADDRESS);
  
  switch (command) {
    case "monitor":
      await simulator.startMonitoring();
      
      // 优雅关闭
      process.on('SIGINT', () => {
        console.log('\nShutting down...');
        simulator.stopMonitoring();
        process.exit(0);
      });
      break;
      
    case "trigger":
      await simulator.triggerAction();
      break;
      
    case "status":
      const status = await simulator.getContractStatus();
      console.log("Contract Status:", JSON.stringify(status, null, 2));
      break;
      
    default:
      console.log("Usage: node LocalDefenderTest.mjs [monitor|trigger|status]");
      console.log("  monitor: Start monitoring deposit events (default)");
      console.log("  trigger: Manually trigger the automation");
      console.log("  status:  Show current contract status");
  }
}

// 检查是否直接运行此文件
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { LocalDefenderSimulator };
