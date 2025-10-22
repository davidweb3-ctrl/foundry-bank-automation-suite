import { ethers } from "ethers";

// 配置
const ANVIL_RPC = "http://localhost:8545";
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const BANK_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // 使用之前部署的地址

// Bank contract ABI
const BANK_ABI = [
  "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
  "function performUpkeep(bytes calldata) external",
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

class LocalChainLinkSimulator {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.isRunning = false;
    this.checkInterval = null;
    this.upkeepId = null;
  }

  // 模拟 ChainLink 的 checkUpkeep 函数
  async checkUpkeep() {
    try {
      console.log("🔍 ChainLink 检查 Upkeep 条件...");
      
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
      console.log("🚀 ChainLink 执行 Upkeep...");
      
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

  // 模拟 ChainLink 的完整自动化流程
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
    console.log(`⏰ 启动 ChainLink 定期检查，间隔: ${intervalMs / 1000} 秒`);
    
    this.isRunning = true;
    this.checkInterval = setInterval(async () => {
      console.log("\n🔄 === ChainLink 定期检查 ===");
      await this.simulateChainLinkAutomation();
    }, intervalMs);
    
    console.log("✅ ChainLink 定期检查已启动，按 Ctrl+C 停止");
  }

  // 停止定期检查
  stopPeriodicCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isRunning = false;
    console.log("⏹️ ChainLink 定期检查已停止");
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

  // 模拟注册 Upkeep
  async registerUpkeep() {
    console.log("📝 模拟注册 ChainLink Upkeep...");
    
    // 生成模拟的 Upkeep ID
    this.upkeepId = Math.floor(Math.random() * 1000000);
    
    console.log("✅ Upkeep 注册成功!");
    console.log(`🆔 Upkeep ID: ${this.upkeepId}`);
    console.log("🔗 模拟 ChainLink Explorer: https://automation.chain.link/anvil/", this.upkeepId);
    
    return this.upkeepId;
  }

  // 监听事件并触发自动化
  startEventMonitoring() {
    console.log("👂 启动 ChainLink 事件监听...");
    
    this.bank.on("Deposit", async (depositor, amount, newBalance) => {
      console.log("\n🔔 存款事件检测到:");
      console.log(`   👤 存款人: ${depositor}`);
      console.log(`   💰 金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
      
      // 模拟 ChainLink 触发检查
      console.log("🤖 ChainLink 检测到事件，触发检查...");
      const checkResult = await this.checkUpkeep();
      
      if (checkResult.upkeepNeeded) {
        console.log("🎯 ChainLink 条件满足，执行自动化...");
        await this.performUpkeep();
      } else {
        console.log("⏳ ChainLink 条件未满足，等待下次检查");
      }
    });
    
    this.bank.on("AutoTransfer", (to, amount, remainingBalance) => {
      console.log("\n🔄 自动转移事件:");
      console.log(`   👤 接收人: ${to}`);
      console.log(`   💰 转移金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 剩余余额: ${ethers.formatEther(remainingBalance)} ETH`);
    });
    
    console.log("✅ ChainLink 事件监听已启动");
  }
}

async function main() {
  console.log("🔗 === 本地 ChainLink Automation 测试 ===\n");
  
  const simulator = new LocalChainLinkSimulator(ANVIL_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    // 1. 注册模拟 Upkeep
    console.log("📝 === 注册 ChainLink Upkeep ===");
    await simulator.registerUpkeep();
    
    // 2. 检查当前状态
    console.log("\n📊 === 检查当前状态 ===");
    const status = await simulator.getContractStatus();
    console.log("合约状态:", JSON.stringify(status, null, 2));
    
    // 3. 模拟一次 ChainLink Automation
    console.log("\n🤖 === 模拟 ChainLink Automation ===");
    await simulator.simulateChainLinkAutomation();
    
    // 4. 启动事件监听
    console.log("\n👂 === 启动事件监听 ===");
    simulator.startEventMonitoring();
    
    // 5. 启动定期检查
    console.log("\n⏰ === 启动定期检查 ===");
    simulator.startPeriodicCheck(5000); // 每5秒检查一次
    
    // 6. 显示测试指令
    console.log("\n🧪 === 测试指令 ===");
    console.log("在另一个终端运行以下命令来测试:");
    console.log(`forge script script/SimulateDeposit.s.sol --rpc-url ${ANVIL_RPC} --broadcast --private-key 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`);
    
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

export { LocalChainLinkSimulator };
