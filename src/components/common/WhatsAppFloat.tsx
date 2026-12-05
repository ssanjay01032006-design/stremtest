import React from 'react';
import { MessageCircle } from 'lucide-react';

const WHATSAPP_NUMBER = '917397436722';

export const WhatsAppFloat: React.FC = () => {
  const text = encodeURIComponent(
    'Hello Strem Studio! I have a question regarding your courses, products, or gift hampers.'
  );
  const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;

  return (
    <a
      href={waUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat with us on WhatsApp"
      style={{
        position: 'fixed',
        right: '20px',
        bottom: '22px',
        zIndex: 999,
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.55rem',
        backgroundColor: '#25D366',
        color: '#FFFFFF',
        padding: '0.78rem 1.15rem',
        borderRadius: '999px',
        fontWeight: 700,
        fontSize: '0.9rem',
        textDecoration: 'none',
        boxShadow: '0 10px 26px rgba(37, 211, 102, 0.38)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = '0 14px 30px rgba(37, 211, 102, 0.45)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 10px 26px rgba(37, 211, 102, 0.38)';
      }}
    >
      <MessageCircle size={20} />
      <span className="whatsapp-float-label">WhatsApp Us</span>
      <style>{`
        @media (max-width: 600px) {
          .whatsapp-float-label {
            display: none;
          }
        }
      `}</style>
    </a>
  );
};
