import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2, ChevronRight, MessageSquare, ShieldCheck } from 'lucide-react';

export const Contact: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'Course Inquiry',
    message: ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div style={{ minHeight: '85vh', backgroundColor: 'var(--color-cream)', padding: '3.5rem 0 6rem 0' }}>
      <div className="container" style={{ maxWidth: '1080px' }}>
        
        {/* Breadcrumb */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
          <Link to="/" style={{ color: 'var(--color-berry)', textDecoration: 'none' }}>Home</Link>
          <ChevronRight size={14} />
          <span>Contact Us</span>
        </div>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', backgroundColor: 'var(--color-blush)', color: 'var(--color-berry)', padding: '0.35rem 0.85rem', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '1rem' }}>
            <MessageSquare size={14} />
            Studio Concierge
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', color: 'var(--color-plum)', lineHeight: 1.2, marginBottom: '0.75rem' }}>
            Get in Touch with Strem
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1.05rem', maxWidth: '640px', margin: '0 auto', lineHeight: 1.6 }}>
            Whether you have a question about masterclasses, custom gift hampers, physical orders, or payment assistance, our studio concierge is here to help.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: '2.5rem' }}>
          
          {/* Contact Details Card */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '1px solid var(--border-subtle)',
              padding: 'clamp(1.75rem, 3.5vw, 2.5rem)',
              boxShadow: 'var(--shadow-sm)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.75rem'
            }}
          >
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.5rem' }}>
                Studio Atelier & Headquarters
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
                Official registered merchant entity operating Strem Academy and online bakery e-commerce boutique.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--color-blush)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-berry)', flexShrink: 0 }}>
                  <MapPin size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-berry)', letterSpacing: '0.04em' }}>Registered Operational Address</div>
                  <div style={{ color: 'var(--color-plum)', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.2rem' }}>
                    Strem Studio & Atelier
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.5 }}>
                    84 7 2 Nd Street, Sabinaagr Ext Muthapudupet,<br />
                    Ambattur Tiruvallur, Tiruvallur, TN, IN, 600055
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--color-blush)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-berry)', flexShrink: 0 }}>
                  <Mail size={20} />
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-berry)', letterSpacing: '0.04em' }}>Official Support Email</div>
                  <a href="mailto:info.strem@gmail.com" style={{ color: 'var(--color-plum)', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.2rem', display: 'block', textDecoration: 'none', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                    info.strem@gmail.com
                  </a>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Responses within 12 business hours</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--color-blush)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-berry)', flexShrink: 0 }}>
                  <Phone size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-berry)', letterSpacing: '0.04em' }}>Helpline & WhatsApp Concierge</div>
                  <div style={{ color: 'var(--color-plum)', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.2rem' }}>
                    +91 73974 36722 / +91 93630 36722
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Call or WhatsApp support available</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: 'var(--color-blush)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-berry)', flexShrink: 0 }}>
                  <Clock size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-berry)', letterSpacing: '0.04em' }}>Operating Hours</div>
                  <div style={{ color: 'var(--color-plum)', fontWeight: 600, fontSize: '0.95rem', marginTop: '0.2rem' }}>
                    Monday – Saturday: 9:00 AM – 6:00 PM IST
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Closed on National Holidays</div>
                </div>
              </div>
            </div>

            <div style={{ backgroundColor: 'var(--color-cream)', borderRadius: '16px', padding: '1.25rem', border: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: 'auto' }}>
              <ShieldCheck size={24} color="#2E7D32" style={{ flexShrink: 0 }} />
              <div style={{ fontSize: '0.86rem', color: 'var(--color-plum)', lineHeight: 1.5 }}>
                <strong>Razorpay Verified Merchant:</strong> All online payments are encrypted and processed securely.
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '24px',
              border: '1px solid var(--border-subtle)',
              padding: 'clamp(1.75rem, 3.5vw, 2.5rem)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--color-plum)', marginBottom: '0.4rem' }}>
              Send Us a Message
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
              Fill out this concierge form and our team will get back to you promptly.
            </p>

            {submitted ? (
              <div style={{ backgroundColor: '#E8F5E9', border: '1px solid #C8E6C9', borderRadius: '16px', padding: '2rem', textAlign: 'center', color: '#2E7D32' }}>
                <CheckCircle2 size={44} style={{ margin: '0 auto 1rem' }} />
                <h4 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>Message Received!</h4>
                <p style={{ fontSize: '0.92rem', margin: 0, color: '#388E3C' }}>
                  Thank you for reaching out. A studio concierge member will review your note and respond to <strong>{form.email}</strong> within 12 business hours.
                </p>
                <button
                  type="button"
                  onClick={() => { setSubmitted(false); setForm({ name: '', email: '', phone: '', subject: 'Course Inquiry', message: '' }); }}
                  className="btn btn-primary"
                  style={{ marginTop: '1.5rem' }}
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Priyadarshini Rao"
                    className="input-field"
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={e => setForm({ ...form, email: e.target.value })}
                      placeholder="e.g. name@example.com"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                      Phone / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                    Topic / Department
                  </label>
                  <select
                    value={form.subject}
                    onChange={e => setForm({ ...form, subject: e.target.value })}
                    className="input-field"
                    style={{ cursor: 'pointer' }}
                  >
                    <option value="Course Inquiry">Online Masterclass & Curriculum</option>
                    <option value="Order Tracking">Physical Bakery Order / Tracking</option>
                    <option value="Gift Hampers">Luxury Gift Hamper Customization</option>
                    <option value="Payment Assistance">Razorpay Payment / Invoicing Assistance</option>
                    <option value="Corporate / Bulk">Corporate Gifting & Studio Collaborations</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.84rem', fontWeight: 600, color: 'var(--color-plum)', marginBottom: '0.35rem' }}>
                    Your Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })}
                    placeholder="Tell us how we can assist you..."
                    className="input-field"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', width: '100%' }}
                >
                  <Send size={18} />
                  <span>Send Message to Concierge</span>
                </button>
              </form>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};
