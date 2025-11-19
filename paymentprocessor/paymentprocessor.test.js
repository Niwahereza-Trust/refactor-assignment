// const PaymentProcessor = require("./paymentprocessor");
const PaymentProcessor = require("./paymentprocessor_refactored")

describe("PaymentProcessor", () => {
  let apiClient;
  let processor;

  beforeEach(() => {
    apiClient = { post: jest.fn() };
    processor = new PaymentProcessor(apiClient);
  });

  test("should process a valid amount", async () => {
    apiClient.post.mockResolvedValue({
      status: 200,
      data: { message: "Payment successful" }
    });

    const result = await processor.process(100);

    expect(result).toEqual({ message: "Payment successful" });
    expect(apiClient.post).toHaveBeenCalledWith("/pay", { amount: 100 });
  });

  test("should throw error on invalid amount", async () => {
    await expect(processor.process(0)).rejects.toThrow("Invalid amount");
    await expect(processor.process(-5)).rejects.toThrow("Invalid amount");
  });

  test("should throw error when payment fails", async () => {
    apiClient.post.mockResolvedValue({
      status: 400,
      data: {}
    });

    await expect(processor.process(100)).rejects.toThrow("Payment failed");
  });

  test("should throw error when API returns nothing", async () => {
    apiClient.post.mockResolvedValue(null);

    await expect(processor.process(100)).rejects.toThrow("Payment failed");
  });
});
