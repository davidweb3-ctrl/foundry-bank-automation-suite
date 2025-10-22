import { ethers } from "ethers";

// 配置
const ANVIL_RPC = "http://localhost:8545";
const PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"; // Anvil 第一个账户私钥（owner）

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function deposit() external payable",
  "event Deposit(address indexed depositor, uint256 amount, uint256 newBalance)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

async function main() {
  console.log("=== Simple Anvil + Defender Simulation ===\n");
  
  // 连接到 Anvil
  const provider = new ethers.JsonRpcProvider(ANVIL_RPC);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  
  console.log("Connected to Anvil");
  console.log("Wallet address:", wallet.address);
  
  // 获取 Bank 合约地址（需要先部署）
  const bankAddress = process.env.BANK_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  console.log("Bank address:", bankAddress);
  
  const bank = new ethers.Contract(bankAddress, BANK_ABI, wallet);
  
  try {
    // 检查合约状态
    const [balance, threshold] = await Promise.all([
      bank.getBalance(),
      bank.threshold()
    ]);
    
    console.log(`\nCurrent balance: ${ethers.formatEther(balance)} ETH`);
    console.log(`Threshold: ${ethers.formatEther(threshold)} ETH`);
    console.log(`Should trigger: ${balance >= threshold ? "YES" : "NO"}`);
    
    // 模拟 Defender Action
    console.log("\n=== Simulating Defender Action ===");
    
    if (balance >= threshold) {
      console.log("Balance is above threshold, executing autoTransfer...");
      
      const tx = await bank.autoTransfer();
      console.log("Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("Transaction confirmed in block:", receipt.blockNumber);
      console.log("Gas used:", receipt.gasUsed.toString());
      
      // 检查新余额
      const newBalance = await bank.getBalance();
      console.log(`New balance: ${ethers.formatEther(newBalance)} ETH`);
      
    } else {
      console.log("Balance is below threshold, no action needed");
      
      // 模拟存款以触发自动化
      console.log("\n=== Simulating Deposit to Trigger Automation ===");
      const depositAmount = ethers.parseEther("1.5");
      
      console.log(`Depositing ${ethers.formatEther(depositAmount)} ETH...`);
      const depositTx = await bank.deposit({ value: depositAmount });
      await depositTx.wait();
      
      console.log("Deposit completed!");
      
      const newBalance = await bank.getBalance();
      console.log(`New balance: ${ethers.formatEther(newBalance)} ETH`);
      
      // 现在应该触发自动化
      if (newBalance >= threshold) {
        console.log("\nBalance is now above threshold, executing autoTransfer...");
        const autoTx = await bank.autoTransfer();
        await autoTx.wait();
        
        const finalBalance = await bank.getBalance();
        console.log(`Final balance: ${ethers.formatEther(finalBalance)} ETH`);
      }
    }
    
    // 监听事件
    console.log("\n=== Setting up Event Monitoring ===");
    
    bank.on("Deposit", (depositor, amount, newBalance) => {
      console.log("\n🔔 Deposit Event Detected:");
      console.log(`  Depositor: ${depositor}`);
      console.log(`  Amount: ${ethers.formatEther(amount)} ETH`);
      console.log(`  New Balance: ${ethers.formatEther(newBalance)} ETH`);
    });
    
    bank.on("AutoTransfer", (to, amount, remainingBalance) => {
      console.log("\n🔄 AutoTransfer Event Detected:");
      console.log(`  To: ${to}`);
      console.log(`  Amount: ${ethers.formatEther(amount)} ETH`);
      console.log(`  Remaining: ${ethers.formatEther(remainingBalance)} ETH`);
    });
    
    console.log("Event monitoring active. Make deposits to test automation.");
    console.log("Press Ctrl+C to stop monitoring.");
    
    // 保持运行
    process.on('SIGINT', () => {
      console.log('\nStopping monitoring...');
      bank.removeAllListeners();
      process.exit(0);
    });
    
    // 保持进程运行
    await new Promise(() => {});
    
  } catch (error) {
    console.error("Error:", error.message);
    
    if (error.message.includes("could not detect network")) {
      console.log("\n💡 Make sure Anvil is running:");
      console.log("   anvil --host 0.0.0.0 --port 8545");
    }
    
    if (error.message.includes("contract not deployed")) {
      console.log("\n💡 Deploy the Bank contract first:");
      console.log("   forge script script/DeployBank.s.sol --rpc-url http://localhost:8545 --broadcast --private-key 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
    }
  }
}

// 检查是否直接运行此文件
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
