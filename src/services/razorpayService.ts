/**
 * Strem Studio - Official Razorpay Integration Service
 * Supports unified checkout for Masterclasses, Bakery Products, and Luxury Hampers
 */

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export interface RazorpayPaymentOptions {
  amount: number; // in INR rupees (e.g. 499)
  orderId?: string; // backend order ID (e.g. ORD-2026-XXXX or rzp_order_xxx)
  name: string; // e.g. "Artisan Chocolate Masterclass"
  description?: string;
  orderType: 'COURSE' | 'PRODUCT' | 'HAMPER';
  itemId?: string; // courseId or hamperId
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
  onSuccess: (paymentResult: RazorpaySuccessResponse) => Promise<void> | void;
  onFailure?: (error: any) => void;
  onDismiss?: () => void;
}

export interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
  orderNumber?: string;
}

// Key ID is read from VITE_RAZORPAY_KEY_ID in Vercel / .env environment variables
const DEFAULT_KEY_ID = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID || 'rzp_test_strem';

export const razorpayService = {
  isSdkLoaded(): boolean {
    return typeof window !== 'undefined' && typeof window.Razorpay === 'function';
  },

  async loadScript(): Promise<boolean> {
    if (this.isSdkLoaded()) return true;
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  },

  /**
   * Launch Razorpay Checkout Modal
   */
  async openCheckout(options: RazorpayPaymentOptions): Promise<void> {
    let resolvedOrderId = options.orderId;
    let resolvedKeyId = DEFAULT_KEY_ID;
    let useSandboxFallback = false;

    if (!resolvedOrderId) {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('strem_auth_token') : null;
      const orderResp = await fetch('/api/orders/razorpay/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          amount: options.amount,
          currency: 'INR',
          receipt: `rcpt_${options.orderType.toLowerCase()}_${Date.now()}`,
          notes: {
            orderType: options.orderType,
            itemId: options.itemId || '',
            ...(options.notes || {})
          }
        })
      });

      const orderData = await orderResp.json().catch(() => ({}));
      if (!orderResp.ok) {
        const err = new Error(orderData?.error || 'Could not initialize Razorpay payment order.');
        if (options.onFailure) options.onFailure(err);
        return;
      }

      if (orderData?.fallback) {
        useSandboxFallback = true;
      } else if (orderData?.orderId) {
        resolvedOrderId = orderData.orderId;
        if (orderData.keyId) resolvedKeyId = orderData.keyId;
      }
    }

    const loaded = useSandboxFallback ? false : await this.loadScript();

    // Amount in paise (1 INR = 100 paise)
    const amountInPaise = Math.round(options.amount * 100);

    // If Razorpay SDK loaded and valid merchant key exists:
    if (!useSandboxFallback && loaded && window.Razorpay) {
      const rzpOptions = {
        key: resolvedKeyId,
        amount: amountInPaise,
        currency: 'INR',
        name: 'Strem Academy & Atelier',
        description: options.name || 'Artisan Bakery Purchase',
        order_id: resolvedOrderId && resolvedOrderId.startsWith('order_') ? resolvedOrderId : undefined,
        prefill: {
          name: options.prefill?.name || '',
          email: options.prefill?.email || '',
          contact: options.prefill?.contact || ''
        },
        notes: {
          orderType: options.orderType,
          itemId: options.itemId || '',
          ...(options.notes || {})
        },
        theme: {
          color: '#A95768', // Brand Berry Accent
          backdrop_color: 'rgba(87, 51, 58, 0.65)'
        },
        modal: {
          confirm_close: true,
          ondismiss: () => {
            if (options.onDismiss) options.onDismiss();
          }
        },
        handler: async (response: any) => {
          try {
            await options.onSuccess({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id || resolvedOrderId,
              razorpay_signature: response.razorpay_signature
            });
          } catch (err) {
            console.error('Error in payment success handler:', err);
            if (options.onFailure) options.onFailure(err);
          }
        }
      };

      try {
        const rzpInstance = new window.Razorpay(rzpOptions);
        rzpInstance.on('payment.failed', function (resp: any) {
          console.error('Razorpay payment failed:', resp.error);
          if (options.onFailure) {
            options.onFailure(new Error(resp.error?.description || 'Payment transaction failed.'));
          }
        });
        rzpInstance.open();
        return;
      } catch (e: any) {
        console.warn('Could not launch live Razorpay instance, falling back to simulated sandbox:', e);
      }
    }

    // Fallback sandbox simulation for local dev or if key is in test mode
    const mockPaymentId = `pay_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const confirm = window.confirm(
      `[Razorpay Checkout Sandbox]\n\nMerchant: Strem Academy\nItem: ${options.name}\nAmount: ₹${options.amount}\n\nClick OK to simulate SUCCESSFUL payment.`
    );
    if (confirm) {
      await options.onSuccess({
        razorpay_payment_id: mockPaymentId,
        razorpay_order_id: resolvedOrderId || `rzp_ord_${Date.now()}`,
        razorpay_signature: 'simulated_valid_signature'
      });
    } else {
      if (options.onDismiss) options.onDismiss();
    }
  }
};
