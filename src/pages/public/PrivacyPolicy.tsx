import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, ChevronRight, Eye } from 'lucide-react';

export const PrivacyPolicy: React.FC = () => {
  return (
    <div style={{ minHeight: '85vh', backgroundColor: 'var(--color-cream)', padding: '3.5rem 0 6rem 0' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--color-berry)', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span>Privacy Policy</span>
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
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: '#E8F5E9', color: '#2E7D32', padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '1rem' }}>
            <ShieldCheck size={14} />
            Data Protection & Privacy
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: 'var(--color-plum)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
            Privacy Policy
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', lineHeight: 1.6, margin: 0 }}>
            Your privacy is of utmost importance to Strem. Learn how we safeguard your personal data.
          </p>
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
              1. Information We Collect
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              When you use Strem (strem.com), we collect information to deliver a personalized, seamless culinary learning and shopping experience:
            </p>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: 0 }}>
              <li><strong>Account Credentials:</strong> Name, email address, password hash, and student profile preferences.</li>
              <li><strong>Delivery Information:</strong> Physical shipping address, apartment/suite, city, state, postal pincode, and contact telephone number for physical bakery orders and gift hampers.</li>
              <li><strong>Course Learning Data:</strong> Video lesson completion checkboxes, curriculum progression, and diploma certifications.</li>
              <li><strong>Technical Data:</strong> Browser user agent, device screen dimensions, session tokens, and IP address for security verification.</li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              2. Payment Data & Razorpay Security
            </h2>
            <div style={{ backgroundColor: 'var(--color-cream)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '1.25rem 1.5rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: 'var(--color-berry)', marginBottom: '0.4rem' }}>
                <Lock size={16} /> 100% Secure Payment Processing
              </div>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', margin: 0 }}>
                All digital transactions are encrypted via 256-bit SSL and processed directly through <strong>Razorpay Payment Gateway</strong> (RBI-compliant and PCI-DSS Level 1 certified). Strem does not store or process your credit/debit card numbers, CVVs, net banking passwords, or UPI MPINs.
              </p>
            </div>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Razorpay adheres to stringent security protocols established by the Reserve Bank of India, ensuring your payment details remain confidential and protected against fraud.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              3. How We Use Your Information
            </h2>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.5rem', margin: 0 }}>
              <li>To grant immediate online access to purchased cake-baking masterclasses and student resources.</li>
              <li>To dispatch and fulfill physical bakery merchandise and gift hamper orders via logistics partners.</li>
              <li>To email order confirmation receipts, payment invoices, and shipment tracking numbers.</li>
              <li>To verify student identity and prevent fraudulent transactions or chargebacks.</li>
              <li>To provide concierge customer assistance when requested by you.</li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              4. Cookies and Session Storage
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              We use functional local storage and lightweight cookies to remember your authenticated student session, active shopping cart items, and wishlist preferences. We do not sell or monetize personal browsing history to third-party ad brokers.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              5. Third-Party Disclosures
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              We share minimal necessary data only with certified service providers essential for operating the platform: Razorpay (payment processing), logistics/courier services (shipping name, address, and phone number), and transactional email providers (receipts and invoices).
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', marginBottom: '0.5rem' }}>
              Data Protection & Privacy Officer
            </h3>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              If you have inquiries regarding your personal data or wish to request data correction or deletion, please write to us at <strong>info.strem@gmail.com</strong>.
            </p>
          </section>
        </div>

      </div>
    </div>
  );
};
