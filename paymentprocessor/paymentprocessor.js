class PaymentProcessor {
  constructor(apiClient) {
    this.apiClient = apiClient;
  }

  async process(amount) {
    if (amount <= 0) {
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
