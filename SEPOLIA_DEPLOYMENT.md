# Sepolia 测试网 + OpenZeppelin Defender 部署指南

## 🚀 完整部署流程

### 步骤 1: 环境准备

#### 1.1 获取测试网 ETH
```bash
# Sepolia 测试网水龙头
# 1. https://sepoliafaucet.com/
# 2. https://faucet.sepolia.dev/
# 3. https://sepolia-faucet.pk910.de/
```

#### 1.2 配置环境变量
创建 `.env` 文件：
```bash
# 网络配置
RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_private_key_here

# 合约地址（部署后填入）
BANK_ADDRESS=

# OpenZeppelin Defender 配置
RELAYER_API_KEY=your_relayer_api_key
RELAYER_API_SECRET=your_relayer_api_secret

# Etherscan 配置
ETHERSCAN_API_KEY=your_etherscan_api_key
INFURA_API_KEY=your_infura_api_key
```

### 步骤 2: 部署 Bank 合约

#### 2.1 部署到 Sepolia
```bash
# 部署合约
forge script script/DeployBank.s.sol --rpc-url sepolia --broadcast --verify --private-key $PRIVATE_KEY

# 记录部署的合约地址
echo "BANK_ADDRESS=0x..." >> .env
```

#### 2.2 验证部署
```bash
# 检查合约状态
cast call $BANK_ADDRESS "getBalance()" --rpc-url sepolia
cast call $BANK_ADDRESS "threshold()" --rpc-url sepolia
```

### 步骤 3: 配置 OpenZeppelin Defender

#### 3.1 创建 Defender 账户
1. 访问 [OpenZeppelin Defender](https://defender.openzeppelin.com/)
2. 使用 GitHub 或邮箱注册
3. 创建新项目

#### 3.2 创建 Relayer
1. 进入 "Relayers" 页面
2. 点击 "Create Relayer"
3. 配置：
   ```
   Name: Bank Automation Relayer
   Network: Sepolia
   Gas Policy: Fast
   ```
4. 保存 API Key 和 Secret

#### 3.3 创建 Action
1. 进入 "Actions" 页面
2. 点击 "Create Action"
3. 配置：
   ```
   Name: Bank Auto Transfer Action
   Network: Sepolia
   Runtime: Node.js 18.x
   ```

4. 使用以下代码：
```javascript
const { ethers } = require("ethers");

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)"
];

exports.handler = async function(event) {
  try {
    console.log("Defender Action triggered:", event);
    
    const { BANK_ADDRESS } = process.env;
    
    // Get relayer signer
    const relayer = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY);
    
    // Connect to Bank contract
    const bank = new ethers.Contract(BANK_ADDRESS, BANK_ABI, relayer);
    
    // Check current balance and threshold
    const [balance, threshold] = await Promise.all([
      bank.getBalance(),
      bank.threshold()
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
    const tx = await bank.autoTransfer();
    console.log("Transaction sent:", tx.hash);
    
    // Wait for confirmation
    const receipt = await tx.wait();
    console.log("Transaction confirmed in block:", receipt.blockNumber);
    
    // Get updated stats
    const stats = await bank.getStats();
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
    console.error("Error in Defender Action:", error);
    return { 
      success: false, 
      error: error.message,
      stack: error.stack
    };
  }
};
```

5. 配置环境变量：
   ```
   BANK_ADDRESS: 0x... (您的 Bank 合约地址)
   RELAYER_PRIVATE_KEY: {{ secrets.RELAYER_PRIVATE_KEY }}
   ```

#### 3.4 创建 Sentinel
1. 进入 "Sentinels" 页面
2. 点击 "Create Sentinel"
3. 配置：
   ```
   Name: Bank Balance Monitor
   Network: Sepolia
   Address: [您的 Bank 合约地址]
   ```
4. 设置触发条件：
   ```json
   {
     "eventSignature": "Deposit(address,uint256,uint256)",
     "functionSignature": "deposit()"
   }
   ```
5. 配置 Action：
   - 选择 "Action" 类型
   - 选择您创建的 "Bank Auto Transfer Action"
   - 设置触发条件为 "每次事件触发时"

### 步骤 4: 测试 Defender Action

#### 4.1 手动测试 Action
1. 在 Actions 页面点击 "Test"
2. 查看执行日志和结果

#### 4.2 测试 Sentinel
1. 向 Bank 合约发送存款交易
2. 观察 Sentinel 是否触发 Action

#### 4.3 使用测试脚本
```bash
# 模拟存款
forge script script/SimulateDeposit.s.sol --rpc-url sepolia --broadcast --private-key $PRIVATE_KEY

# 检查状态
cast call $BANK_ADDRESS "getBalance()" --rpc-url sepolia
cast call $BANK_ADDRESS "getStats()" --rpc-url sepolia
```

### 步骤 5: 监控和维护

#### 5.1 查看执行历史
- Actions 页面查看执行记录
- Sentinels 页面查看触发历史

#### 5.2 设置告警
- 配置邮件通知
- 设置 Slack 集成
- 配置失败重试

## 🔧 故障排除

### 常见问题

1. **部署失败**
   - 检查私钥和 RPC URL
   - 确保账户有足够的 ETH
   - 检查网络连接

2. **Defender Action 失败**
   - 检查环境变量配置
   - 验证合约地址
   - 检查权限设置

3. **Sentinel 不触发**
   - 检查事件签名
   - 验证合约地址
   - 检查网络配置

## 📊 测试验证

### 验证清单
- [ ] 合约部署成功
- [ ] Defender Relayer 创建
- [ ] Action 配置正确
- [ ] Sentinel 设置完成
- [ ] 手动测试通过
- [ ] 自动触发正常
- [ ] 监控告警工作

### 测试命令
```bash
# 检查合约状态
cast call $BANK_ADDRESS "getBalance()" --rpc-url sepolia
cast call $BANK_ADDRESS "threshold()" --rpc-url sepolia

# 模拟存款
forge script script/SimulateDeposit.s.sol --rpc-url sepolia --broadcast

# 手动触发
cast send $BANK_ADDRESS "autoTransfer()" --private-key $PRIVATE_KEY --rpc-url sepolia
```

## 🎯 下一步

完成 Sepolia 测试后：
1. **部署到主网**
2. **配置生产环境 Defender**
3. **设置监控告警**
4. **进行压力测试**

---

**注意**: 请确保在测试网环境中进行所有测试，避免在主网使用真实资金！
