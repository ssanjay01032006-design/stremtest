import React from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, CheckCircle2, ChevronRight, AlertCircle, Clock } from 'lucide-react';

export const RefundPolicy: React.FC = () => {
  return (
    <div style={{ minHeight: '85vh', backgroundColor: 'var(--color-cream)', padding: '3.5rem 0 6rem 0' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--color-berry)', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span>Cancellation & Refund Policy</span>
        </div>

        {/* Header Banner */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '24px',
            border: '1px solid var(--border-subtle)',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            boxShadow: 'var(--shadow-sm)',
            marginBottom: '2rem'
          }}
        >
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '1rem' }}>
            <RefreshCw size={14} />
            Customer Protection
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: 'var(--color-plum)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
            Cancellation, Return & Refund Policy
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', lineHeight: 1.6, margin: 0 }}>
            Transparent guidelines on order cancellations, returns for physical items, and fast refund processing timelines.
          </p>
        </div>

        {/* Highlight Callout Box (Razorpay Mandatory Clause) */}
        <div
          style={{
            backgroundColor: '#FFF5F7',
            border: '1.5px solid var(--color-rose)',
            borderRadius: '20px',
            padding: '1.5rem 1.75rem',
            marginBottom: '2rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '1rem'
          }}
        >
          <Clock size={24} color="var(--color-berry)" style={{ flexShrink: 0, marginTop: '3px' }} />
          <div>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', fontWeight: 700, margin: '0 0 0.35rem 0' }}>
              Standard Refund Processing Timeline: 5 to 7 Business Days
            </h3>
            <p style={{ color: 'var(--color-plum)', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
              Once an eligible cancellation or return request is verified and approved, refunds are initiated immediately and credited back to the customer's <strong>original payment method / source account within 5 to 7 working days</strong> in accordance with standard Indian banking and Razorpay payment settlement cycles.
            </p>
          </div>
        </div>

        {/* Content Body */}
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '24px',
            border: '1px solid var(--border-subtle)',
            padding: 'clamp(1.75rem, 4vw, 3rem)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            flexDirection: 'column',
            gap: '2rem',
            color: 'var(--color-plum)',
            lineHeight: 1.8,
            fontSize: '0.96rem'
          }}
        >
          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              1. Online Masterclasses & Digital Courses
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              Strem Academy provides immediate, unrestricted digital access to proprietary video lessons, instructional techniques, and downloadable formula sheets upon successful payment.
            </p>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: 0 }}>
              <li>
                <strong>7-Day Course Satisfaction Window:</strong> If you face technical impediments accessing the course or find that the curriculum does not match its advertised outline, you may contact our concierge at <strong>info.strem@gmail.com</strong> within 7 days of purchase.
              </li>
              <li>
                If less than 20% of the course video lessons have been consumed and no diploma certificate has been issued, our support team will process a 100% full refund to your original payment method.
              </li>
              <li>
                Fully completed masterclasses with issued completion diplomas are non-refundable.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              2. Physical Products & Baking Essentials
            </h2>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: 0 }}>
              <li>
                <strong>Damaged or Defective Items:</strong> While we package our artisan equipment with premium protective cushioning, if your parcel arrives damaged in transit, defective, or with an incorrect item, please notify us within <strong>7 calendar days</strong> of delivery with photographic evidence.
              </li>
              <li>
                We will dispatch an immediate free replacement or process a full refund to your bank account / card within <strong>5–7 working days</strong>.
              </li>
              <li>
                <strong>Return Condition:</strong> The physical item must be unused, unwashed, and returned in its original studio packaging with tags intact.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              3. Curated Gift Hampers
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Because our luxury gift hampers contain perishable, handcrafted, small-batch confectionery and customized packaging, order cancellations must be requested within <strong>12 hours</strong> of placing the order (before culinary assembly commences). Once baked, assembled, or dispatched, gift hampers cannot be returned unless transit damage has occurred.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              4. How to Request a Cancellation or Refund
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              To initiate a cancellation or refund, please reach out to our Concierge Desk with your Order ID:
            </p>
            <div style={{ backgroundColor: 'var(--color-cream)', padding: '1.25rem', borderRadius: '14px', border: '1px solid var(--border-subtle)', fontSize: '0.92rem' }}>
              <div><strong>Email:</strong> info.strem@gmail.com (Subject: "Refund Request - [Your Order ID]")</div>
              <div style={{ marginTop: '0.35rem' }}><strong>Concierge WhatsApp / Phone:</strong> +91 73974 36722 / +91 93630 36722</div>
              <div style={{ marginTop: '0.35rem' }}><strong>Operating Hours:</strong> Monday – Saturday, 9:00 AM – 6:00 PM IST</div>
            </div>
          </section>
        </div>

      </div>
    </div>
  );
};
