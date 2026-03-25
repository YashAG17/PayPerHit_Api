// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract PayPerHit {
    address public owner;
    uint256 public immutable apiPriceWei;
    uint256 public nextPaymentId;

    error PayPerHit__WrongPayment();
    error PayPerHit__NotOwner();
    error PayPerHit__TransferFailed();

    event ApiPaid(
        uint256 indexed paymentId,
        address indexed user,
        uint256 amount,
        string endpoint
    );

    event Withdrawn(address indexed owner, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert PayPerHit__NotOwner();
        _;
    }

    constructor(uint256 _apiPriceWei) {
        owner = msg.sender;
        apiPriceWei = _apiPriceWei;
        nextPaymentId = 1;
    }

    function payForApi(string calldata endpoint) external payable returns (uint256 paymentId) {
        if (msg.value != apiPriceWei) revert PayPerHit__WrongPayment();

        paymentId = nextPaymentId++;
        emit ApiPaid(paymentId, msg.sender, msg.value, endpoint);
    }

    function withdraw() external onlyOwner {
        uint256 bal = address(this).balance;
        (bool ok, ) = payable(owner).call{value: bal}("");
        if (!ok) revert PayPerHit__TransferFailed();
        emit Withdrawn(owner, bal);
    }
}