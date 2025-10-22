// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Script.sol";

interface IBank {
    function deposit() external payable;
    function getBalance() external view returns (uint256);
    function threshold() external view returns (uint256);
    function getStats() external view returns (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold);
}

contract TriggerDefender is Script {
    address constant BANK_ADDRESS = 0xe800876188444972B93662F723A660c19ae9ACcD;
    
    function run() external {
        IBank bank = IBank(BANK_ADDRESS);
        
        console.log("=== Trigger Defender Action Test ===");
        console.log("Bank Address:", BANK_ADDRESS);
        
        vm.startBroadcast();
        
        // Check current state
        uint256 balance = bank.getBalance();
        uint256 threshold = bank.threshold();
        console.log("Current Balance:", balance / 1e18, "ETH");
        console.log("Threshold:", threshold / 1e18, "ETH");
        
        // Deposit to trigger automation
        if (balance < threshold) {
            uint256 depositAmount = threshold - balance + 0.1 ether; // Add 0.1 ETH buffer
            console.log("Depositing", depositAmount / 1e18, "ETH to trigger automation");
            bank.deposit{value: depositAmount}();
            console.log("Deposit completed");
            
            uint256 newBalance = bank.getBalance();
            console.log("New Balance:", newBalance / 1e18, "ETH");
            console.log("Should trigger Defender Action:", newBalance >= threshold ? "YES" : "NO");
        } else {
            console.log("Balance already above threshold");
        }
        
        // Show final stats
        (uint256 bal, uint256 totalDeposits, uint256 totalTransfers, uint256 thresh) = bank.getStats();
        console.log("\n=== Final Statistics ===");
        console.log("Balance:", bal / 1e18, "ETH");
        console.log("Total Deposits:", totalDeposits / 1e18, "ETH");
        console.log("Total Transfers:", totalTransfers / 1e18, "ETH");
        console.log("Threshold:", thresh / 1e18, "ETH");
        
        vm.stopBroadcast();
    }
}
