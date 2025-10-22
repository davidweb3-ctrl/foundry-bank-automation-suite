import { ethers } from "ethers";

// 配置
const ANVIL_RPC = "http://localhost:8545";
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const BANK_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

// Bank contract ABI
const BANK_ABI = [
  "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
  "function performUpkeep(bytes calldata) external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)"
];

class LocalChainLinkSimulator {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.isRunning = false;
    this.checkInterval = null;
  }

  // 模拟 ChainLink 的 checkUpkeep 函数
  async checkUpkeep() {
    try {
      console.log("🔍 检查 ChainLink Upkeep 条件...");
      
      const [upkeepNeeded, performData] = await this.bank.checkUpkeep("0x");
      
      if (upkeepNeeded) {
        console.log("✅ Upkeep 条件满足，需要执行");
        return { upkeepNeeded: true, performData };
      } else {
        console.log("❌ Upkeep 条件不满足，无需执行");
        return { upkeepNeeded: false, performData };
      }
    } catch (error) {
      console.error("❌ 检查 Upkeep 时出错:", error.message);
      return { upkeepNeeded: false, performData: "0x", error: error.message };
    }
  }

  // 模拟 ChainLink 的 performUpkeep 函数
  async performUpkeep(performData = "0x") {
    try {
      console.log("🚀 执行 ChainLink Upkeep...");
      
      const tx = await this.bank.performUpkeep(performData);
      console.log(`📤 交易发送: ${tx.hash}`);
      
      const receipt = await tx.wait();
      console.log(`✅ 交易确认: 区块 ${receipt.blockNumber}`);
      console.log(`⛽ Gas 使用: ${receipt.gasUsed.toString()}`);
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error("❌ 执行 Upkeep 时出错:", error.message);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 模拟 ChainLink 的自动化检查
  async simulateChainLinkAutomation() {
    console.log("🤖 === 模拟 ChainLink Automation ===");
    
    // 1. 检查条件
    const checkResult = await this.checkUpkeep();
    
    if (checkResult.upkeepNeeded) {
      // 2. 执行 Upkeep
      const performResult = await this.performUpkeep(checkResult.performData);
      
      if (performResult.success) {
        console.log("✅ ChainLink Automation 执行成功");
        
        // 3. 检查执行后的状态
        const [balance, threshold] = await Promise.all([
          this.bank.getBalance(),
          this.bank.threshold()
        ]);
        
        console.log(`💰 执行后余额: ${ethers.formatEther(balance)} ETH`);
        console.log(`🎯 阈值: ${ethers.formatEther(threshold)} ETH`);
        console.log(`✅ 仍需要 Upkeep: ${balance >= threshold ? "是" : "否"}`);
      } else {
        console.log("❌ ChainLink Automation 执行失败");
      }
    } else {
      console.log("ℹ️ 无需执行 ChainLink Automation");
    }
    
    return checkResult;
  }

  // 启动定期检查（模拟 ChainLink 的定期检查）
  startPeriodicCheck(intervalMs = 10000) {
    console.log(`⏰ 启动定期检查，间隔: ${intervalMs / 1000} 秒`);
    
    this.isRunning = true;
    this.checkInterval = setInterval(async () => {
      console.log("\n🔄 === 定期检查 ===");
      await this.simulateChainLinkAutomation();
    }, intervalMs);
    
    console.log("✅ 定期检查已启动，按 Ctrl+C 停止");
  }

  // 停止定期检查
  stopPeriodicCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isRunning = false;
    console.log("⏹️ 定期检查已停止");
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

async function main() {
  console.log("🔗 === 本地 ChainLink Automation 测试 ===\n");
  
  const simulator = new LocalChainLinkSimulator(ANVIL_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    // 1. 检查当前状态
    console.log("📊 === 检查当前状态 ===");
    const status = await simulator.getContractStatus();
    console.log("合约状态:", JSON.stringify(status, null, 2));
    
    // 2. 模拟一次 ChainLink Automation
    console.log("\n🤖 === 模拟 ChainLink Automation ===");
    await simulator.simulateChainLinkAutomation();
    
    // 3. 启动定期检查
    console.log("\n⏰ === 启动定期检查 ===");
    simulator.startPeriodicCheck(5000); // 每5秒检查一次
    
    // 优雅关闭
    process.on('SIGINT', () => {
      console.log('\n👋 停止 ChainLink 模拟...');
      simulator.stopPeriodicCheck();
      process.exit(0);
    });
    
    // 保持运行
    await new Promise(() => {});
    
  } catch (error) {
    console.error("❌ 错误:", error.message);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
