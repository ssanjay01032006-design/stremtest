import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Mail, Phone, MapPin, Globe, Share2, Video } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer id="site-footer" style={{ backgroundColor: '#000000', color: '#FFF8F5', paddingTop: '5rem', paddingBottom: '3rem' }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '3rem', marginBottom: '4rem' }}>
          
          {/* Brand Info */}
          <div style={{ gridColumn: 'span 1' }}>
            <div style={{ marginBottom: '1.2rem' }}>
              <Link to="/" style={{ display: 'inline-block', fontFamily: 'var(--font-display)', fontSize: '2.2rem', fontWeight: 600, color: '#FFF8F5', textDecoration: 'none', letterSpacing: '0.02em', lineHeight: 1 }}>
                Strem
              </Link>
            </div>
            <p style={{ color: 'var(--color-rose)', fontSize: '0.92rem', lineHeight: 1.7, marginBottom: '1.5rem' }}>
              An elegant online cake-baking academy where aspiring and passionate bakers master professional techniques, palette textures, and artisanal designs from home.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <a href="#instagram" aria-label="Instagram" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid var(--color-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF8F5', transition: 'all 0.2s' }}>
                <Globe size={17} />
              </a>
              <a href="#youtube" aria-label="YouTube" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid var(--color-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF8F5', transition: 'all 0.2s' }}>
                <Video size={17} />
              </a>
              <a href="#share" aria-label="Share" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid var(--color-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFF8F5', transition: 'all 0.2s' }}>
                <Share2 size={17} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-blush)', marginBottom: '1.2rem' }}>
              Academy Masterclasses
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem' }}>
              <li><Link to="/courses" style={{ color: '#FFF8F5', opacity: 0.85 }}>All Baking Courses</Link></li>
              <li><Link to="/gift-hampers" style={{ color: 'var(--color-blush)', fontWeight: 600 }}>Luxury Gift Hampers</Link></li>
              <li><Link to="/courses?category=cake-decorating" style={{ color: '#FFF8F5', opacity: 0.85 }}>Buttercream Techniques</Link></li>
              <li><Link to="/courses?category=cake-baking" style={{ color: '#FFF8F5', opacity: 0.85 }}>Sponge Perfection</Link></li>
              <li><Link to="/courses?category=fondant-art" style={{ color: '#FFF8F5', opacity: 0.85 }}>Fondant Architecture</Link></li>
              <li><Link to="/courses?category=chocolate-techniques" style={{ color: '#FFF8F5', opacity: 0.85 }}>Ganache & Chocolate</Link></li>
            </ul>
          </div>

          {/* Navigation */}
          <div>
            <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-blush)', marginBottom: '1.2rem' }}>
              Explore
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.92rem' }}>
              <li><Link to="/#about" style={{ color: '#FFF8F5', opacity: 0.85 }}>About the Studio</Link></li>
              <li><Link to="/courses" style={{ color: '#FFF8F5', opacity: 0.85 }}>Academy Masterclasses</Link></li>
              <li><Link to="/shop" style={{ color: '#FFF8F5', opacity: 0.85 }}>Artisan Bakery Shop</Link></li>
              <li><Link to="/contact" style={{ color: '#FFF8F5', opacity: 0.85 }}>Contact & Concierge</Link></li>
              <li><Link to="/signin" style={{ color: '#FFF8F5', opacity: 0.85 }}>Student Portal</Link></li>
            </ul>
          </div>

          {/* Contact & Support */}
          <div>
            <h4 style={{ fontFamily: 'var(--font-sans)', fontSize: '0.95rem', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--color-blush)', marginBottom: '1.2rem' }}>
              Studio Concierge
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.9rem', color: '#FFF8F5', opacity: 0.85 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Mail size={16} color="var(--color-rose)" />
                <a href="mailto:info.strem@gmail.com" style={{ color: '#FFF8F5', textDecoration: 'none' }}>info.strem@gmail.com</a>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Phone size={16} color="var(--color-rose)" />
                <span>+91 73974 36722 / +91 93630 36722</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                <MapPin size={16} color="var(--color-rose)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>84 7 2 Nd Street, Sabinaagr Ext Muthapudupet, Ambattur Tiruvallur, Tiruvallur, TN, IN, 600055</span>
              </div>
              <div style={{ marginTop: '0.25rem' }}>
                <Link to="/contact" style={{ color: 'var(--color-blush)', fontSize: '0.86rem', fontWeight: 600, textDecoration: 'underline' }}>
                  Open Concierge Support Form →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Razorpay Verified Trust Banner (Mandatory for Merchant Onboarding) */}
        <div style={{ padding: '1.25rem 1.5rem', backgroundColor: '#0D080A', borderRadius: '16px', border: '1px solid rgba(220, 165, 175, 0.25)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', marginBottom: '2.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'rgba(46, 125, 50, 0.2)', color: '#4CAF50', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              ✓
            </div>
            <div>
              <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFF8F5' }}>
                100% Secure Payment Guarantee
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--color-rose)' }}>
                Powered by Razorpay • UPI (GPay/PhonePe/Paytm), Cards, NetBanking, & Wallets
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem', color: 'var(--color-rose)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <span>🔒 256-Bit SSL Encryption</span>
            <span>•</span>
            <span>PCI-DSS Level 1 Certified</span>
            <span>•</span>
            <span>RBI Compliant</span>
          </div>
        </div>

        {/* Bottom Legal Policies Bar (Razorpay Required Links) */}
        <div style={{ paddingTop: '2rem', borderTop: '1px solid rgba(220, 165, 175, 0.2)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', fontSize: '0.82rem', color: 'var(--color-rose)' }}>
          <div>
            &copy; {new Date().getFullYear()} Strem Academy & Studio. All rights reserved. Made with <Heart size={13} style={{ display: 'inline', color: 'var(--color-rose)', verticalAlign: 'middle' }} /> for passionate bakers.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem' }}>
            <Link to="/terms-and-conditions" style={{ color: 'var(--color-rose)', textDecoration: 'none' }}>Terms & Conditions</Link>
            <Link to="/privacy-policy" style={{ color: 'var(--color-rose)', textDecoration: 'none' }}>Privacy Policy</Link>
            <Link to="/refund-policy" style={{ color: 'var(--color-rose)', textDecoration: 'none' }}>Cancellation & Refund</Link>
            <Link to="/shipping-policy" style={{ color: 'var(--color-rose)', textDecoration: 'none' }}>Shipping & Delivery</Link>
            <Link to="/contact" style={{ color: 'var(--color-rose)', textDecoration: 'none' }}>Contact Us</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
