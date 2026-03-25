const payPerHitAbi = [
  {
    type: "function",
    name: "apiPriceWei",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }]
  },
  {
    type: "function",
    name: "payForApi",
    stateMutability: "payable",
    inputs: [{ name: "endpoint", type: "string" }],
    outputs: [{ name: "paymentId", type: "uint256" }]
  },
  {
    type: "function",
    name: "withdraw",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: []
  },
  {
    type: "event",
    name: "ApiPaid",
    anonymous: false,
    inputs: [
      { indexed: true, name: "paymentId", type: "uint256" },
      { indexed: true, name: "user", type: "address" },
      { indexed: false, name: "amount", type: "uint256" },
      { indexed: false, name: "endpoint", type: "string" }
    ]
  }
];

module.exports = { payPerHitAbi };