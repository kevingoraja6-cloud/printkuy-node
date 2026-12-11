declare module 'midtrans-client' {
  type Config = { isProduction: boolean; serverKey: string; clientKey: string };
  class Snap {
    constructor(config: Config);
    createTransaction(parameters: Record<string, unknown>): Promise<{ token: string; redirect_url: string }>;
  }
  class CoreApi {
    constructor(config: Config);
    transaction: {
      status(orderId: string): Promise<{
        order_id: string;
        gross_amount: string | number;
        transaction_status: string;
        fraud_status?: string;
        payment_type?: string;
      }>;
    };
  }
  const midtransClient: { Snap: typeof Snap; CoreApi: typeof CoreApi };
  export = midtransClient;
}
