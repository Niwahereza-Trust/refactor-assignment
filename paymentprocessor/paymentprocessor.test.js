const PaymentProcessor = require('./paymentprocessor');

describe('PaymentProcessor', () => {
  let apiClient;
  let processor;

  beforeEach(() => {
    apiClient = { post: jest.fn() };
    processor = new PaymentProcessor(apiClient);
  });

  test('processes a valid credit card payment', () => {
    const metadata = { cardNumber: '123', expiry: '12/25' };

    const transaction = processor.processPayment(
      100,
      'USD',
      'user123',
      'credit_card',
      metadata,
      null,
      0
    );

    expect(apiClient.post).toHaveBeenCalledWith(
      '/payments/credit',
      expect.objectContaining({
        userId: 'user123',
        originalAmount: 100,
        finalAmount: 100,
      })
    );

    expect(transaction.paymentMethod).toBe('credit_card');
  });

  test('throws for invalid credit card metadata', () => {
    expect(() =>
      processor.processPayment(
        100,
        'USD',
        'user123',
        'credit_card',
        {},
        null,
        0
      )
    ).toThrow('Invalid card metadata');
  });

  test('applies SUMMER20 discount correctly', () => {
    const metadata = { paypalAccount: 'user@paypal.com' };

    const tx = processor.processPayment(
      100,
      'USD',
      'user123',
      'paypal',
      metadata,
      'SUMMER20',
      0
    );

    expect(tx.finalAmount).toBe(80); // 20% discount
  });

  test('applies WELCOME10 discount correctly', () => {
    const metadata = { paypalAccount: 'user@paypal.com' };

    const tx = processor.processPayment(
      50,
      'USD',
      'user123',
      'paypal',
      metadata,
      'WELCOME10',
      0
    );

    expect(tx.finalAmount).toBe(40);
  });

  test('converts currency when not USD', () => {
    const metadata = { paypalAccount: 'user@paypal.com' };

    const tx = processor.processPayment(
      100,
      'EUR',
      'user123',
      'paypal',
      metadata,
      null,
      0
    );

    // 100 * 1.2 (conversion rate)
    expect(tx.finalAmount).toBe(120);
  });

  test('refundPayment processes refund correctly', () => {
    const refund = processor.refundPayment(
      'tx123',
      'user123',
      'duplicate',
      100,
      'USD',
      {}
    );

    expect(apiClient.post).toHaveBeenCalledWith(
      '/payments/refund',
      expect.any(Object)
    );

    expect(refund.netAmount).toBe(95); // 5% fee
  });
});
