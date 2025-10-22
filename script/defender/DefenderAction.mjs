import { Defender } from "@openzeppelin/defender-sdk";
import dotenv from "dotenv";
import { ethers } from "ethers";
dotenv.config();

const { RELAYER_API_KEY, RELAYER_API_SECRET, BANK_ADDRESS, RPC_URL } = process.env;

const client = new Defender({
  apiKey: RELAYER_API_KEY,
  apiSecret: RELAYER_API_SECRET,
});

// Bank contract ABI
const BANK_ABI = [
  "function autoTransfer() external",
  "function getBalance() external view returns (uint256)",
  "function threshold() external view returns (uint256)",
  "function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold)",
  "event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance)"
];

export async function handler(event) {
  try {
    console.log("Defender Action triggered:", event);
    
    // Get relayer signer
    const relayer = client.relaySigner({ speed: "fast" });
    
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
}

// Helper function to create Sentinel configuration
export function createSentinelConfig() {
  return {
    name: "Bank Auto Transfer Sentinel",
    network: "sepolia", // or your target network
    addresses: [BANK_ADDRESS],
    abi: BANK_ABI,
    confirmLevel: 1,
    conditions: [
      {
        eventSignature: "Deposit(address,uint256,uint256)",
        functionSignature: "deposit()",
        // Trigger when deposit is made
      }
    ],
    action: {
      type: "webhook",
      url: "https://your-webhook-url.com/defender-action",
      // Or use Defender Action
      actionId: "your-action-id"
    }
  };
}

// Helper function to create Action configuration
export function createActionConfig() {
  return {
    name: "Bank Auto Transfer Action",
    network: "sepolia",
    code: `
      const { ethers } = require("ethers");
      
      // Bank contract ABI
      const BANK_ABI = [
        "function autoTransfer() external",
        "function getBalance() external view returns (uint256)",
        "function threshold() external view returns (uint256)"
      ];
      
      exports.handler = async function(event) {
        const { BANK_ADDRESS } = process.env;
        
        // Get relayer signer
        const relayer = new ethers.Wallet(process.env.RELAYER_PRIVATE_KEY);
        
        // Connect to Bank contract
        const bank = new ethers.Contract(BANK_ADDRESS, BANK_ABI, relayer);
        
        // Check if automation should trigger
        const balance = await bank.getBalance();
        const threshold = await bank.threshold();
        
        if (balance < threshold) {
          return { success: false, reason: "Balance below threshold" };
        }
        
        // Execute autoTransfer
        const tx = await bank.autoTransfer();
        await tx.wait();
        
        return { success: true, txHash: tx.hash };
      };
    `,
    environmentVariables: {
      BANK_ADDRESS: BANK_ADDRESS,
      RELAYER_PRIVATE_KEY: "{{ secrets.RELAYER_PRIVATE_KEY }}"
    }
  };
}

if (require.main === module) {
  console.log("Defender Action configuration:");
  console.log("1. Create a Sentinel to monitor Bank contract");
  console.log("2. Configure Action to execute autoTransfer");
  console.log("3. Set up webhook or direct action trigger");
  
  console.log("\nSentinel Config:", JSON.stringify(createSentinelConfig(), null, 2));
  console.log("\nAction Config:", JSON.stringify(createActionConfig(), null, 2));
}
