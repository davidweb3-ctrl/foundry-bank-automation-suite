// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Bank {
    address public owner;
    uint256 public threshold;
    uint256 public totalDeposits;
    uint256 public totalTransfers;
    
    // Events
    event Deposit(address indexed depositor, uint256 amount, uint256 newBalance);
    event AutoTransfer(address indexed to, uint256 amount, uint256 remainingBalance);
    event ThresholdUpdated(uint256 oldThreshold, uint256 newThreshold);
    event OwnerUpdated(address indexed oldOwner, address indexed newOwner);
    
    // Errors
    error InsufficientBalance();
    error BelowThreshold();
    error InvalidAmount();
    error Unauthorized();
    error TransferFailed();
    
    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }
    
    modifier onlyAutomation() {
        // Allow owner or automation services to call autoTransfer
        if (msg.sender != owner && msg.sender != address(this)) revert Unauthorized();
        _;
    }

    constructor(uint256 _threshold) payable {
        owner = msg.sender;
        threshold = _threshold;
        if (msg.value > 0) {
            totalDeposits += msg.value;
            emit Deposit(msg.sender, msg.value, address(this).balance);
        }
    }

    function deposit() external payable {
        if (msg.value == 0) revert InvalidAmount();
        
        totalDeposits += msg.value;
        emit Deposit(msg.sender, msg.value, address(this).balance);
    }

    function autoTransfer() external onlyAutomation {
        uint256 balance = address(this).balance;
        if (balance < threshold) revert BelowThreshold();
        
        uint256 amount = balance / 2;
        if (amount == 0) revert InsufficientBalance();
        
        totalTransfers += amount;
        
        (bool success, ) = payable(owner).call{value: amount}("");
        if (!success) revert TransferFailed();
        
        emit AutoTransfer(owner, amount, address(this).balance);
    }
    
    function checkUpkeep(bytes calldata) external view returns (bool upkeepNeeded, bytes memory) {
        upkeepNeeded = address(this).balance >= threshold;
        return (upkeepNeeded, "");
    }
    
    function performUpkeep(bytes calldata) external {
        this.autoTransfer();
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }
    
    function getStats() external view returns (
        uint256 balance,
        uint256 _totalDeposits,
        uint256 _totalTransfers,
        uint256 _threshold
    ) {
        return (address(this).balance, totalDeposits, totalTransfers, threshold);
    }
    
    function updateThreshold(uint256 _newThreshold) external onlyOwner {
        uint256 oldThreshold = threshold;
        threshold = _newThreshold;
        emit ThresholdUpdated(oldThreshold, _newThreshold);
    }
    
    function updateOwner(address _newOwner) external onlyOwner {
        if (_newOwner == address(0)) revert InvalidAmount();
        address oldOwner = owner;
        owner = _newOwner;
        emit OwnerUpdated(oldOwner, _newOwner);
    }
    
    // Emergency function to withdraw all funds (only owner)
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        if (balance == 0) revert InsufficientBalance();
        
        (bool success, ) = payable(owner).call{value: balance}("");
        if (!success) revert TransferFailed();
        
        emit AutoTransfer(owner, balance, 0);
    }
}
