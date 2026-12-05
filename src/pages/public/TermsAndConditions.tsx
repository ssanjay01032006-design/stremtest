import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, FileText, CheckCircle2, ChevronRight, Scale } from 'lucide-react';

export const TermsAndConditions: React.FC = () => {
  return (
    <div style={{ minHeight: '85vh', backgroundColor: 'var(--color-cream)', padding: '3.5rem 0 6rem 0' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--color-berry)', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span>Terms & Conditions</span>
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
            <Scale size={14} />
            Legal Agreement
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: 'var(--color-plum)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
            Terms and Conditions
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', lineHeight: 1.6, margin: 0 }}>
            Effective Date: November 2026 • Last Updated: November 29, 2026 • Governing Law: Republic of India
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
              1. Acceptance of Terms
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Welcome to <strong>Strem Academy & Studio</strong> ("Strem", "we", "us", or "our"), accessible via <strong>strem.com</strong>. By visiting our website, signing up for an account, purchasing an online masterclass, or ordering physical baking goods or gift hampers, you agree to be bound by these Terms and Conditions and our associated policies. If you do not agree, please discontinue using the platform.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              2. Nature of Services and Products
            </h2>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.6rem', margin: 0 }}>
              <li>
                <strong>Online Cake Masterclasses (Digital Services):</strong> Structured video lessons, downloadable recipe conversions, studio demonstrations, and certificates of completion.
              </li>
              <li>
                <strong>Physical Baking Products & Tools:</strong> Studio linen aprons, cake scrapers, turntable stands, pastry spatulas, and artisanal baking essentials.
              </li>
              <li>
                <strong>Curated Luxury Gift Hampers:</strong> Handcrafted celebratory gift boxes, packaging items, and bespoke confectionery hampers.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              3. User Eligibility & Accounts
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              To access course material or complete purchases, you may be required to create an account. You agree to provide accurate, true, and complete information. You are solely responsible for safeguarding your login credentials. If you suspect unauthorized access to your account, you must notify our concierge immediately at <strong>info.strem@gmail.com</strong>.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              4. Pricing, Currency, and Payment Gateway
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.75rem' }}>
              All prices displayed on Strem are in <strong>Indian Rupees (INR ₹)</strong> and are inclusive of applicable taxes unless specified otherwise. We reserve the right to amend course or product pricing at any time without retroactive adjustment.
            </p>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Online payments are processed securely through <strong>Razorpay Payment Gateway</strong> (Razorpay Software Private Limited), supporting UPI (Google Pay, PhonePe, Paytm, BHIM), Credit Cards, Debit Cards, NetBanking, and authorized digital wallets. Strem does not store raw credit/debit card numbers or CVVs on its servers. All transactions adhere to RBI and PCI-DSS compliance standards.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              5. Intellectual Property Rights
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              All curriculum videos, high-definition lesson footage, recipe ratios, photography, graphics, trademarks, logos, and written content available on this platform are the exclusive intellectual property of Strem Studio. Enrolled students are granted a personal, non-exclusive, non-transferable license for self-paced study. Any unauthorized recording, ripping, redistribution, reselling, or public broadcasting of course videos is strictly prohibited.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              6. Cancellation and Refund Policy
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Please review our separate <Link to="/refund-policy" style={{ color: 'var(--color-berry)', fontWeight: 600 }}>Refund & Cancellation Policy</Link>, which governs return requests, cancellation windows, and the 5–7 business days refund turnaround time.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              7. Governing Law & Jurisdiction
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              These Terms shall be governed by and construed in accordance with the laws of the Republic of India. Any legal dispute or proceeding arising from these Terms shall be subject to the exclusive jurisdiction of the competent courts in India.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', marginBottom: '0.5rem' }}>
              Concierge & Grievance Contact
            </h3>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Strem Academy & Studio • Email: <strong>info.strem@gmail.com</strong> • Phone: <strong>+91 73974 36722 / +91 93630 36722</strong> • Operational Address: 84 7 2 Nd Street, Sabinaagr Ext Muthapudupet, Ambattur Tiruvallur, Tiruvallur, TN, IN, 600055.
            </p>
          </section>
        </div>

      </div>
    </div>
  );
};
