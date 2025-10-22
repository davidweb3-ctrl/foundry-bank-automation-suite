import { ethers } from "ethers";

// 配置
const SEPOLIA_RPC = "https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq";
const PRIVATE_KEY = "542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b";
const BANK_ADDRESS = "0xe800876188444972B93662F723A660c19ae9ACcD";

// ChainLink 合约地址 (Sepolia)
const LINK_TOKEN = "0x779877A7B0D9E8603169DdbD7836e478b4624789";
const AUTOMATION_REGISTRAR = "0x9aCf150bC6fF0D38b4b5d02C8678f82a44C8F482";

class ChainLinkConfigHelper {
  constructor(rpcUrl, privateKey, bankAddress) {
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    this.wallet = new ethers.Wallet(privateKey, this.provider);
    this.bank = new ethers.Contract(bankAddress, [
      "function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory)",
      "function performUpkeep(bytes calldata) external",
      "function getBalance() external view returns (uint256)",
      "function threshold() external view returns (uint256)",
      "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)"
    ], this.wallet);
    this.linkToken = new ethers.Contract(LINK_TOKEN, [
      "function balanceOf(address) external view returns (uint256)",
      "function transfer(address, uint256) external returns (bool)"
    ], this.wallet);
  }

  // 检查配置状态
  async checkConfigurationStatus() {
    console.log("🔍 === ChainLink 配置状态检查 ===\n");
    
    try {
      // 1. 检查 LINK 余额
      const linkBalance = await this.linkToken.balanceOf(this.wallet.address);
      console.log("💰 LINK 余额:", ethers.formatEther(linkBalance), "LINK");
      
      // 2. 检查 Bank 合约状态
      const [balance, threshold, stats] = await Promise.all([
        this.bank.getBalance(),
        this.bank.threshold(),
        this.bank.getStats()
      ]);
      
      console.log("🏦 Bank 合约状态:");
      console.log(`   💰 当前余额: ${ethers.formatEther(balance)} ETH`);
      console.log(`   🎯 阈值: ${ethers.formatEther(threshold)} ETH`);
      console.log(`   📈 总存款: ${ethers.formatEther(stats.totalDeposits)} ETH`);
      console.log(`   💸 总转移: ${ethers.formatEther(stats.totalTransfers)} ETH`);
      
      // 3. 检查 checkUpkeep 功能
      const [upkeepNeeded, performData] = await this.bank.checkUpkeep("0x");
      console.log("🔍 checkUpkeep 测试:");
      console.log(`   ✅ 需要执行: ${upkeepNeeded ? "是" : "否"}`);
      console.log(`   📝 执行数据: ${performData}`);
      
      return {
        linkBalance: ethers.formatEther(linkBalance),
        bankBalance: ethers.formatEther(balance),
        threshold: ethers.formatEther(threshold),
        upkeepNeeded: upkeepNeeded,
        ready: linkBalance >= ethers.parseEther("0.1")
      };
    } catch (error) {
      console.error("❌ 配置检查失败:", error.message);
      return null;
    }
  }

  // 生成配置信息
  generateConfigurationInfo() {
    console.log("\n📋 === ChainLink Automation 配置信息 ===\n");
    
    console.log("🔗 平台访问:");
    console.log("   URL: https://automation.chain.link/sepolia");
    console.log("   网络: Sepolia 测试网");
    console.log("   钱包: 连接您的 MetaMask 钱包\n");
    
    console.log("📝 Upkeep 配置参数:");
    console.log("   Name: Bank Auto Transfer Sepolia");
    console.log("   Description: Automated transfer when balance exceeds threshold");
    console.log("   Contract Address:", BANK_ADDRESS);
    console.log("   Gas Limit: 200000");
    console.log("   Admin Address:", this.wallet.address);
    console.log("   Check Data: 0x");
    console.log("   Starting Balance: 0.1 LINK\n");
    
    console.log("⚙️ 高级配置:");
    console.log("   Execution Window: 0 (立即执行)");
    console.log("   Check Interval: 10 seconds");
    console.log("   Max Gas Price: 100 gwei");
    console.log("   Enable Monitoring: Yes\n");
    
    console.log("🚨 告警设置:");
    console.log("   执行失败告警: Yes");
    console.log("   余额不足告警: Yes");
    console.log("   Gas 价格过高告警: Yes");
    console.log("   异常活动告警: Yes\n");
  }

  // 生成测试脚本
  generateTestScript() {
    console.log("🧪 === 测试脚本 ===\n");
    
    console.log("1. 检查当前状态:");
    console.log(`   cast call ${BANK_ADDRESS} "getBalance()" --rpc-url $SEPOLIA_RPC_URL\n`);
    
    console.log("2. 测试 checkUpkeep:");
    console.log(`   cast call ${BANK_ADDRESS} "checkUpkeep(bytes)" 0x --rpc-url $SEPOLIA_RPC_URL\n`);
    
    console.log("3. 存款触发自动化:");
    console.log(`   cast send ${BANK_ADDRESS} "deposit()" --value 0.6ether --private-key $PRIVATE_KEY --rpc-url $SEPOLIA_RPC_URL\n`);
    
    console.log("4. 检查执行结果:");
    console.log(`   cast call ${BANK_ADDRESS} "getStats()" --rpc-url $SEPOLIA_RPC_URL\n`);
  }

  // 生成监控命令
  generateMonitoringCommands() {
    console.log("📊 === 监控命令 ===\n");
    
    console.log("1. 实时监控余额:");
    console.log(`   watch -n 5 "cast call ${BANK_ADDRESS} 'getBalance()' --rpc-url $SEPOLIA_RPC_URL"\n`);
    
    console.log("2. 检查统计信息:");
    console.log(`   cast call ${BANK_ADDRESS} "getStats()" --rpc-url $SEPOLIA_RPC_URL\n`);
    
    console.log("3. 查看合约事件:");
    console.log(`   cast logs --from-block latest ${BANK_ADDRESS} --rpc-url $SEPOLIA_RPC_URL\n`);
  }

  // 生成完整配置指南
  async generateFullGuide() {
    console.log("🚀 === ChainLink Automation 完整配置指南 ===\n");
    
    // 检查当前状态
    const status = await this.checkConfigurationStatus();
    if (!status) {
      console.log("❌ 无法获取配置状态");
      return;
    }
    
    // 显示配置信息
    this.generateConfigurationInfo();
    
    // 显示测试脚本
    this.generateTestScript();
    
    // 显示监控命令
    this.generateMonitoringCommands();
    
    // 显示下一步操作
    console.log("🎯 === 下一步操作 ===\n");
    console.log("1. 访问 https://automation.chain.link/sepolia");
    console.log("2. 连接您的钱包");
    console.log("3. 点击 'Register new Upkeep'");
    console.log("4. 填写上述配置参数");
    console.log("5. 提交并等待确认");
    console.log("6. 运行测试脚本验证功能");
    console.log("7. 设置监控和告警");
    
    if (status.ready) {
      console.log("\n✅ 配置就绪，可以开始注册 Upkeep！");
    } else {
      console.log("\n❌ 需要更多 LINK 代币才能注册 Upkeep");
      console.log("💡 请访问: https://faucets.chain.link/sepolia");
    }
  }
}

async function main() {
  const helper = new ChainLinkConfigHelper(SEPOLIA_RPC, PRIVATE_KEY, BANK_ADDRESS);
  
  try {
    await helper.generateFullGuide();
  } catch (error) {
    console.error("❌ 生成配置指南失败:", error.message);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}

export { ChainLinkConfigHelper };
