# ChainLink Automation Sepolia 测试指南

## 🎯 当前状态

- **Bank 合约地址**: `0xe800876188444972B93662F723A660c19ae9ACcD`
- **网络**: Sepolia 测试网
- **当前余额**: 0.5 ETH
- **阈值**: 1 ETH
- **状态**: 等待更多存款以触发自动化

## 🔗 ChainLink Automation 配置步骤

### 步骤 1: 获取测试网 LINK 代币

#### 1.1 访问 ChainLink 水龙头
```
https://faucets.chain.link/sepolia
```

#### 1.2 获取 LINK 代币
- 连接您的钱包
- 选择 Sepolia 网络
- 点击 "Send request" 获取 LINK
- 需要至少 0.1 LINK (100000000000000000 wei)

### 步骤 2: 注册 ChainLink Upkeep

#### 2.1 使用 Foundry 脚本注册
```bash
# 设置环境变量
export SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/3HstPZZtpAqbA85FoT6Kq
export PRIVATE_KEY=542feae82a871b4b68edceaca3db10fb6eb00d8e4254aab557ae805813828d9b

# 运行注册脚本
forge script script/chainlink/ChainLinkSepoliaTest.s.sol --rpc-url $SEPOLIA_RPC_URL --broadcast --private-key $PRIVATE_KEY
```

#### 2.2 手动注册 (推荐)
1. 访问 [ChainLink Automation](https://automation.chain.link/sepolia)
2. 连接钱包
3. 点击 "Register new Upkeep"
4. 填写以下信息：
   ```
   Name: Bank Auto Transfer Sepolia
   Contract Address: 0xe800876188444972B93662F723A660c19ae9ACcD
   Gas Limit: 200000
   Admin Address: [您的钱包地址]
   Check Data: 0x (空)
   Starting Balance: 0.1 LINK
   ```

### 步骤 3: 验证 Upkeep 注册

#### 3.1 检查注册状态
```bash
# 检查 LINK 余额
cast call 0x779877A7B0D9E8603169DdbD7836e478b4624789 "balanceOf(address)" $(cast wallet address --private-key $PRIVATE_KEY) --rpc-url $SEPOLIA_RPC_URL
```

#### 3.2 查看 Upkeep 状态
- 访问 [ChainLink Explorer](https://automation.chain.link/sepolia)
- 搜索您的 Upkeep ID
- 查看执行历史和状态

### 步骤 4: 测试自动化功能

#### 4.1 存款触发自动化
```bash
# 存款使余额超过阈值
cast send 0xe800876188444972B93662F723A660c19ae9ACcD "deposit()" --value 0.6ether --private-key $PRIVATE_KEY --rpc-url $SEPOLIA_RPC_URL
```

#### 4.2 检查执行结果
```bash
# 检查余额变化
cast call 0xe800876188444972B93662F723A660c19ae9ACcD "getBalance()" --rpc-url $SEPOLIA_RPC_URL

# 检查统计信息
cast call 0xe800876188444972B93662F723A660c19ae9ACcD "getStats()" --rpc-url $SEPOLIA_RPC_URL
```

### 步骤 5: 监控和验证

#### 5.1 查看执行历史
- 在 ChainLink Explorer 中查看 Upkeep 执行历史
- 检查执行状态和 Gas 使用情况

#### 5.2 验证自动化结果
- 确认余额已转移
- 检查转移交易哈希
- 验证合约状态更新

## 🧪 测试场景

### 场景 1: 余额低于阈值
- **当前状态**: 0.5 ETH < 1 ETH 阈值
- **预期结果**: 不触发自动化
- **验证方法**: 检查 Upkeep 状态

### 场景 2: 余额超过阈值
- **操作**: 存款 0.6 ETH
- **预期结果**: 触发自动化，转移一半资金
- **验证方法**: 检查余额变化和转移交易

### 场景 3: 持续监控
- **操作**: 多次存款
- **预期结果**: 每次超过阈值都触发自动化
- **验证方法**: 查看执行历史

## 🔧 故障排除

### 常见问题

1. **LINK 余额不足**
   ```bash
   # 检查 LINK 余额
   cast call 0x779877A7B0D9E8603169DdbD7836e478b4624789 "balanceOf(address)" $(cast wallet address --private-key $PRIVATE_KEY) --rpc-url $SEPOLIA_RPC_URL
   ```

2. **Upkeep 注册失败**
   - 检查网络连接
   - 确认 LINK 余额充足
   - 验证合约地址正确

3. **自动化不执行**
   - 检查余额是否超过阈值
   - 确认 Upkeep 状态为 "Active"
   - 查看执行历史

4. **Gas 费用不足**
   - 确保 Upkeep 有足够的 LINK 余额
   - 检查 Gas 限制设置

## 📊 监控指标

### 关键指标
- **Upkeep 状态**: Active/Inactive
- **执行频率**: 每次条件满足时
- **Gas 使用**: 约 40,000 gas
- **成功率**: 目标 100%

### 监控方法
- ChainLink Explorer 查看执行历史
- 合约事件监听
- 余额变化跟踪

## 🎯 测试验证清单

- [ ] 获取测试网 LINK 代币
- [ ] 注册 ChainLink Upkeep
- [ ] 验证 Upkeep 状态
- [ ] 测试存款触发
- [ ] 检查自动化执行
- [ ] 验证余额变化
- [ ] 监控执行历史

## 🚀 下一步

完成 Sepolia 测试后：
1. **部署到主网**
2. **配置生产环境 Upkeep**
3. **设置监控告警**
4. **进行压力测试**

---

**注意**: 请确保在测试网环境中进行所有测试，避免在主网使用真实资金！
