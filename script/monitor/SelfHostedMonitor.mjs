import { ethers } from "ethers";

// 配置
const SEPOLIA_RPC = "https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq";
const PRIVATE_KEY = "542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b";
const BANK_ADDRESS = "0xe800876188444972B93662F723A660c19ae9ACcD";

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

class SelfHostedMonitor {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, BANK_ABI, this.wallet);
    this.isRunning = false;
    this.checkInterval = null;
  }

  // 检查是否需要执行自动化
  async checkAutomation() {
    try {
      const [balance, threshold] = await Promise.all([
        this.bank.getBalance(),
        this.bank.threshold()
      ]);
      
      const shouldTrigger = balance >= threshold;
      
      console.log(`🔍 检查时间: ${new Date().toISOString()}`);
      console.log(`💰 余额: ${ethers.formatEther(balance)} ETH`);
      console.log(`🎯 阈值: ${ethers.formatEther(threshold)} ETH`);
      console.log(`✅ 应该触发: ${shouldTrigger ? "是" : "否"}`);
      
      return { shouldTrigger, balance, threshold };
    } catch (error) {
      console.error("❌ 检查失败:", error.message);
      return { shouldTrigger: false, error: error.message };
    }
  }

  // 执行自动化
  async executeAutomation() {
    try {
      console.log("🚀 执行自动转移...");
      
      const tx = await this.bank.autoTransfer();
      console.log("📤 交易发送:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ 交易确认: 区块", receipt.blockNumber);
      console.log("⛽ Gas 使用:", receipt.gasUsed.toString());
      
      return {
        success: true,
        txHash: tx.hash,
        blockNumber: receipt.blockNumber,
        gasUsed: receipt.gasUsed.toString()
      };
    } catch (error) {
      console.error("❌ 执行失败:", error.message);
      return { success: false, error: error.message };
    }
  }

  // 启动定期监控
  startMonitoring(intervalMs = 30000) {
    console.log(`⏰ 启动监控，检查间隔: ${intervalMs / 1000} 秒`);
    
    this.isRunning = true;
    this.checkInterval = setInterval(async () => {
      console.log("\n" + "=".repeat(50));
      const checkResult = await this.checkAutomation();
      
      if (checkResult.shouldTrigger) {
        console.log("🎯 条件满足，执行自动化...");
        const result = await this.executeAutomation();
        
        if (result.success) {
          console.log("✅ 自动化执行成功");
        } else {
          console.log("❌ 自动化执行失败");
        }
      } else {
        console.log("⏳ 条件未满足，继续监控...");
      }
    }, intervalMs);
    
    console.log("✅ 监控已启动，按 Ctrl+C 停止");
  }

  // 停止监控
  stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
    this.isRunning = false;
    console.log("⏹️ 监控已停止");
  }

  // 监听事件
  startEventMonitoring() {
    console.log("👂 启动事件监听...");
    
    this.bank.on("Deposit", async (depositor, amount, newBalance) => {
      console.log("\n🔔 存款事件检测到:");
      console.log(`   👤 存款人: ${depositor}`);
      console.log(`   💰 金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 新余额: ${ethers.formatEther(newBalance)} ETH`);
      
      // 检查是否需要执行自动化
      const checkResult = await this.checkAutomation();
      if (checkResult.shouldTrigger) {
        console.log("🎯 存款后条件满足，执行自动化...");
        await this.executeAutomation();
      }
    });
    
    this.bank.on("AutoTransfer", (to, amount, remainingBalance) => {
      console.log("\n🔄 自动转移事件:");
      console.log(`   👤 接收人: ${to}`);
      console.log(`   💰 转移金额: ${ethers.formatEther(amount)} ETH`);
      console.log(`   💰 剩余余额: ${ethers.formatEther(remainingBalance)} ETH`);
    });
    
    console.log("✅ 事件监听已启动");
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
  console.log("🏠 === 自建监控服务 ===");
  console.log("💰 完全免费，无需第三方服务");
  console.log("🔧 可自定义监控逻辑和频率\n");
  
  const monitor = new SelfHostedMonitor(SEPOLIA_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    // 显示当前状态
    const status = await monitor.getContractStatus();
    console.log("📊 当前合约状态:");
    console.log(JSON.stringify(status, null, 2));
    
    // 启动事件监听
    monitor.startEventMonitoring();
    
    // 启动定期检查
    monitor.startMonitoring(30000); // 每30秒检查一次
    
    // 优雅关闭
    process.on('SIGINT', () => {
      console.log('\n👋 停止监控...');
      monitor.stopMonitoring();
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

export { SelfHostedMonitor };
