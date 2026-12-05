import React from 'react';
import { Link } from 'react-router-dom';
import { Truck, CheckCircle2, ChevronRight, Package, MapPin, Clock } from 'lucide-react';

export const ShippingPolicy: React.FC = () => {
  return (
    <div style={{ minHeight: '85vh', backgroundColor: 'var(--color-cream)', padding: '3.5rem 0 6rem 0' }}>
      <div className="container" style={{ maxWidth: '960px' }}>
        
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--color-berry)', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span>Shipping & Delivery Policy</span>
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
            <Truck size={14} />
            Logistics & Fulfillment
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', color: 'var(--color-plum)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
            Shipping and Delivery Policy
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', lineHeight: 1.6, margin: 0 }}>
            Reliable, safe delivery of artisan baking equipment, studio linen aprons, and celebratory gift hampers across India.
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
              1. Delivery Coverage
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Strem Studio delivers physical bakery merchandise and curated gift hampers to all serviceable postal pincodes across the Republic of India through premier logistics partners including Blue Dart, Delhivery, DTDC, and India Post Speed Post.
            </p>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              2. Processing & Dispatch Timelines
            </h2>
            <ul style={{ paddingLeft: '1.25rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.6rem', margin: 0 }}>
              <li>
                <strong>Physical Bakery Tools & Essentials:</strong> Orders placed before 1:00 PM IST on working days are processed and dispatched within <strong>24 to 48 hours</strong>.
              </li>
              <li>
                <strong>Artisanal Gift Hampers:</strong> Because confections are baked fresh to order in small batches, gift hampers undergo a <strong>1 to 2 business day</strong> artisanal assembly and curing period prior to dispatch.
              </li>
              <li>
                <strong>Online Masterclasses (Digital Delivery):</strong> Instant digital access is granted automatically within seconds of successful Razorpay payment verification.
              </li>
            </ul>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              3. Shipping Transit Times & Rates
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginTop: '0.75rem' }}>
              <div style={{ backgroundColor: 'var(--color-cream)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--color-plum)', marginBottom: '0.25rem' }}>Standard Delivery</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-berry)', fontWeight: 600, marginBottom: '0.5rem' }}>3 – 5 Business Days</div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
                  ₹70 flat rate for orders below ₹1,500. <strong>FREE Standard Delivery</strong> on all orders ₹1,500 and above.
                </p>
              </div>

              <div style={{ backgroundColor: 'var(--color-cream)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, color: 'var(--color-plum)', marginBottom: '0.25rem' }}>Express Priority Air</div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-berry)', fontWeight: 600, marginBottom: '0.5rem' }}>1 – 2 Business Days</div>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: 0 }}>
                  ₹150 flat rate available for major metropolitan centers and expedited deliveries across India.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.75rem' }}>
              4. Real-Time Order Tracking
            </h2>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              Once your parcel leaves our studio atelier, a confirmation email and SMS containing your live AWB tracking number will be dispatched. You can track your shipment anytime directly on our <Link to="/track-order" style={{ color: 'var(--color-berry)', fontWeight: 600 }}>Live Order Tracking Page</Link>.
            </p>
          </section>

          <section style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '1.5rem' }}>
            <h3 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', marginBottom: '0.5rem' }}>
              Studio Fulfillment Inquiries
            </h3>
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>
              For custom delivery dates, address updates before dispatch, or corporate bulk gifting inquiries, contact our dispatch concierge at <strong>info.strem@gmail.com</strong> or phone <strong>+91 73974 36722 / +91 93630 36722</strong>.
            </p>
          </section>
        </div>

      </div>
    </div>
  );
};
