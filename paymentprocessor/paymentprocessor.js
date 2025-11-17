class PaymentProcessor {
  constructor(apiClient, conversionRate = 1.2) {
    this.apiClient = apiClient;
    this.conversionRate = conversionRate;
  }

  processPayment(
    amount,
    currency,
    userId,
    method,
    metadata,
    discountCode,
    fraudCheck
  ) {
    this._validatePaymentMethod(method, metadata);

    if (fraudCheck > 0) {
      this._runFraudCheck(amount, userId);
    }

    let finalAmount = this._applyDiscount(amount, discountCode);
    finalAmount = this._convertCurrency(finalAmount, currency);

    const transaction = this._createTransaction(
      amount,
      finalAmount,
      currency,
      userId,
      method,
      metadata,
      discountCode,
      fraudCheck
    );

    this._sendToApi(method, transaction);
    this._sendConfirmationEmail(userId, finalAmount, currency);
    this._logAnalytics({
      userId,
      amount: finalAmount,
      currency,
      method,
    });

    return transaction;
  }

  _validatePaymentMethod(method, metadata) {
    const validators = {
      credit_card: () =>
        metadata.cardNumber && metadata.expiry,
      paypal: () =>
        metadata.paypalAccount,
    };

    if (!validators[method] || !validators[method]()) {
      throw new Error(
        method === 'credit_card'
          ? 'Invalid card metadata'
          : method === 'paypal'
          ? 'Invalid PayPal metadata'
          : 'Unsupported payment method'
      );
    }
  }

  _runFraudCheck(amount, userId) {
    if (amount < 100) {
      this._lightFraudCheck(userId, amount);
    } else {
      this._heavyFraudCheck(userId, amount);
    }
  }

  _applyDiscount(amount, code) {
    const discounts = {
      SUMMER20: amount * 0.8,
      WELCOME10: amount - 10,
    };

    return code && discounts[code] ? discounts[code] : amount;
  }

  _convertCurrency(amount, currency) {
    return currency !== 'USD'
      ? amount * this.conversionRate
      : amount;
  }

  _createTransaction(original, final, currency, userId, method, metadata, code, fraud) {
    return {
      userId,
      originalAmount: original,
      finalAmount: final,
      currency,
      paymentMethod: method,
      metadata,
      discountCode: code,
      fraudChecked: fraud,
      timestamp: new Date().toISOString(),
    };
  }

  _sendToApi(method, transaction) {
    const routes = {
      credit_card: '/payments/credit',
      paypal: '/payments/paypal',
    };

    this.apiClient.post(routes[method], transaction);
  }

  _lightFraudCheck(userId, amount) {
    console.log(`Light fraud check for ${userId} (${amount})`);
  }

  _heavyFraudCheck(userId, amount) {
    console.log(`Heavy fraud check for ${userId} (${amount})`);
  }

  _sendConfirmationEmail(userId, amount, currency) {
    console.log(
      `Sending email to ${userId}: Your payment of ${amount} ${currency} was successful.`
    );
  }

  _logAnalytics(data) {
    console.log('Analytics event:', data);
  }

  refundPayment(txId, userId, reason, amount, currency, metadata) {
    const REFUND_FEE_RATE = 0.05;
    const fee = amount * REFUND_FEE_RATE;

    const refund = {
      transactionId: txId,
      userId,
      reason,
      amount,
      currency,
      metadata,
      date: new Date(),
      netAmount: amount - fee,
    };

    this.apiClient.post('/payments/refund', refund);
    return refund;
  }
}

module.exports = PaymentProcessor;
