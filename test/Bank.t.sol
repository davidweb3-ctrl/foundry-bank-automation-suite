// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/Bank.sol";

contract BankTest is Test {
    Bank public bank;
    address public owner = address(0x1);
    address public user1 = address(0x2);
    address public user2 = address(0x3);
    uint256 public constant THRESHOLD = 1 ether;

    function setUp() public {
        // Give test accounts some ETH
        vm.deal(owner, 10 ether);
        vm.deal(user1, 10 ether);
        vm.deal(user2, 10 ether);
        
        vm.startPrank(owner);
        bank = new Bank(THRESHOLD);
        vm.stopPrank();
    }

    function testConstructor() public {
        assertEq(bank.owner(), owner);
        assertEq(bank.threshold(), THRESHOLD);
        assertEq(bank.getBalance(), 0);
    }

    function testDeposit() public {
        vm.startPrank(user1);
        bank.deposit{value: 0.5 ether}();
        vm.stopPrank();
        
        assertEq(address(bank).balance, 0.5 ether);
        assertEq(bank.totalDeposits(), 0.5 ether);
    }

    function testDepositZero() public {
        vm.startPrank(user1);
        vm.expectRevert(Bank.InvalidAmount.selector);
        bank.deposit{value: 0}();
        vm.stopPrank();
    }

    function testAutoTransferBelowThreshold() public {
        vm.startPrank(user1);
        bank.deposit{value: 0.5 ether}();
        vm.stopPrank();
        
        vm.startPrank(owner);
        vm.expectRevert(Bank.BelowThreshold.selector);
        bank.autoTransfer();
        vm.stopPrank();
    }

    function testAutoTransferAboveThreshold() public {
        // Deposit enough to trigger auto transfer
        vm.startPrank(user1);
        bank.deposit{value: 2 ether}();
        vm.stopPrank();
        
        uint256 initialBalance = address(bank).balance;
        uint256 ownerInitialBalance = owner.balance;
        
        // Auto transfer should work (called by owner)
        vm.startPrank(owner);
        bank.autoTransfer();
        vm.stopPrank();
        
        uint256 expectedTransfer = initialBalance / 2;
        assertEq(address(bank).balance, expectedTransfer);
        assertEq(owner.balance, ownerInitialBalance + expectedTransfer);
        assertEq(bank.totalTransfers(), expectedTransfer);
    }

    function testAutoTransferUnauthorized() public {
        vm.startPrank(user1);
        bank.deposit{value: 2 ether}();
        
        // Non-owner should not be able to call autoTransfer
        vm.expectRevert(Bank.Unauthorized.selector);
        bank.autoTransfer();
        vm.stopPrank();
    }

    function testCheckUpkeep() public {
        // Below threshold
        (bool upkeepNeeded,) = bank.checkUpkeep("");
        assertFalse(upkeepNeeded);
        
        // Above threshold
        vm.startPrank(user1);
        bank.deposit{value: 2 ether}();
        vm.stopPrank();
        
        (upkeepNeeded,) = bank.checkUpkeep("");
        assertTrue(upkeepNeeded);
    }

    function testPerformUpkeep() public {
        vm.startPrank(user1);
        bank.deposit{value: 2 ether}();
        vm.stopPrank();
        
        uint256 initialBalance = address(bank).balance;
        uint256 ownerInitialBalance = owner.balance;
        
        // Perform upkeep should work
        bank.performUpkeep("");
        
        uint256 expectedTransfer = initialBalance / 2;
        assertEq(address(bank).balance, expectedTransfer);
        assertEq(owner.balance, ownerInitialBalance + expectedTransfer);
    }

    function testUpdateThreshold() public {
        uint256 newThreshold = 2 ether;
        
        vm.startPrank(owner);
        bank.updateThreshold(newThreshold);
        vm.stopPrank();
        
        assertEq(bank.threshold(), newThreshold);
    }

    function testUpdateThresholdUnauthorized() public {
        vm.startPrank(user1);
        vm.expectRevert(Bank.Unauthorized.selector);
        bank.updateThreshold(2 ether);
        vm.stopPrank();
    }

    function testUpdateOwner() public {
        address newOwner = address(0x4);
        
        vm.startPrank(owner);
        bank.updateOwner(newOwner);
        vm.stopPrank();
        
        assertEq(bank.owner(), newOwner);
    }

    function testUpdateOwnerUnauthorized() public {
        vm.startPrank(user1);
        vm.expectRevert(Bank.Unauthorized.selector);
        bank.updateOwner(address(0x4));
        vm.stopPrank();
    }

    function testUpdateOwnerInvalidAddress() public {
        vm.startPrank(owner);
        vm.expectRevert(Bank.InvalidAmount.selector);
        bank.updateOwner(address(0));
        vm.stopPrank();
    }

    function testEmergencyWithdraw() public {
        vm.startPrank(user1);
        bank.deposit{value: 1 ether}();
        vm.stopPrank();
        
        uint256 initialBalance = address(bank).balance;
        uint256 ownerInitialBalance = owner.balance;
        
        vm.startPrank(owner);
        bank.emergencyWithdraw();
        vm.stopPrank();
        
        assertEq(address(bank).balance, 0);
        assertEq(owner.balance, ownerInitialBalance + initialBalance);
    }

    function testEmergencyWithdrawUnauthorized() public {
        vm.startPrank(user1);
        bank.deposit{value: 1 ether}();
        
        vm.expectRevert(Bank.Unauthorized.selector);
        bank.emergencyWithdraw();
        vm.stopPrank();
    }

    function testGetStats() public {
        vm.startPrank(user1);
        bank.deposit{value: 1 ether}();
        vm.stopPrank();
        
        (uint256 balance, uint256 totalDeposits, uint256 totalTransfers, uint256 threshold) = bank.getStats();
        
        assertEq(balance, 1 ether);
        assertEq(totalDeposits, 1 ether);
        assertEq(totalTransfers, 0);
        assertEq(threshold, THRESHOLD);
    }

    function testEvents() public {
        // Test Deposit event
        vm.startPrank(user1);
        vm.expectEmit(true, false, false, true);
        emit Bank.Deposit(user1, 1 ether, 1 ether);
        bank.deposit{value: 1 ether}();
        vm.stopPrank();
        
        // Test AutoTransfer event
        vm.startPrank(user1);
        bank.deposit{value: 1 ether}(); // Total 2 ether now
        vm.stopPrank();
        
        vm.startPrank(owner);
        vm.expectEmit(true, false, false, true);
        emit Bank.AutoTransfer(owner, 1 ether, 1 ether);
        bank.autoTransfer();
        vm.stopPrank();
    }

    function testMultipleDeposits() public {
        vm.startPrank(user1);
        bank.deposit{value: 0.5 ether}();
        vm.stopPrank();
        
        vm.startPrank(user2);
        bank.deposit{value: 0.5 ether}();
        vm.stopPrank();
        
        assertEq(address(bank).balance, 1 ether);
        assertEq(bank.totalDeposits(), 1 ether);
        
        // Should trigger auto transfer (called by owner)
        vm.startPrank(owner);
        bank.autoTransfer();
        vm.stopPrank();
        assertEq(address(bank).balance, 0.5 ether);
    }
}
