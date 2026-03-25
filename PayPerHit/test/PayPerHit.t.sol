// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "forge-std/Test.sol";
import "../src/PayPerHit.sol";

contract PayPerHitTest is Test {
    PayPerHit payPerHit;

    address alice = address(0xA11CE);
    uint256 constant PRICE = 0.001 ether;

    function setUp() public {
        payPerHit = new PayPerHit(PRICE);
        vm.deal(alice, 1 ether);
    }

    function testPayForApiWorks() public {
        vm.prank(alice);
        uint256 paymentId = payPerHit.payForApi{value: PRICE}("weather");
        assertEq(paymentId, 1);
        assertEq(address(payPerHit).balance, PRICE);
    }

    function testWrongPaymentReverts() public {
        vm.prank(alice);
        vm.expectRevert(PayPerHit.PayPerHit__WrongPayment.selector);
        payPerHit.payForApi{value: 0.0005 ether}("weather");
    }

    function testWithdrawWorks() public {
        vm.prank(alice);
        payPerHit.payForApi{value: PRICE}("weather");

        uint256 ownerBefore = address(this).balance;
        payPerHit.withdraw();
        uint256 ownerAfter = address(this).balance;

        assertEq(ownerAfter, ownerBefore + PRICE);
    }
}