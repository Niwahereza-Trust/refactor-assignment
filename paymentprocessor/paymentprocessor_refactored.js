class PaymentProcessor {
  constructor(apiClient) {
    if (!apiClient || typeof apiClient.post !== "function") {
      throw new Error("Invalid API client");
    }
    this.apiClient = apiClient;
  }

  validateAmount(amount) {
    return typeof amount === "number" && amount > 0;
  }

  async process(amount) {
    if (!this.validateAmount(amount)) {
      throw new Error("Invalid amount");
    }

    const response = await this.apiClient.post("/pay", { amount });

    if (!response || response.status !== 200) {
      throw new Error("Payment failed");
    }

    return response.data;
  }
}

module.exports = PaymentProcessor;
