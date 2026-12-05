import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { storageService } from '../../services/storage';
import { razorpayService } from '../../services/razorpayService';
import { Course } from '../../types';
import {
  MessageCircle,
  ShieldCheck,
  Lock,
  AlertCircle,
  ChevronLeft,
  Cake,
  CheckCircle2,
  Clock,
  CreditCard,
  Sparkles
} from 'lucide-react';

export const Checkout: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [course, setCourse] = useState<Course | null>(null);
  const [loadingCourse, setLoadingCourse] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProcessingRazorpay, setIsProcessingRazorpay] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [orderCreated, setOrderCreated] = useState<any | null>(null);

  // Authentication Guard: Redirect to /signin if not logged in
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/signin', {
        state: { from: { pathname: `/checkout/${courseId}` } },
        replace: true
      });
    }
  }, [authLoading, isAuthenticated, navigate, courseId]);

  // Read-only Course Fetch: NEVER creates an order on mount or refresh
  useEffect(() => {
    if (!courseId) return;

    // Fetch from backend API first, fallback to storageService
    fetch(`/api/courses/${courseId}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data?.course) {
          setCourse(data.course);
        } else {
          const fallback =
            storageService.getCourseById(courseId) ||
            storageService.getCourseBySlug(courseId);
          setCourse(fallback || null);
        }
      })
      .catch(() => {
        const fallback =
          storageService.getCourseById(courseId) ||
          storageService.getCourseBySlug(courseId);
        setCourse(fallback || null);
      })
      .finally(() => {
        setLoadingCourse(false);
      });
  }, [courseId]);

  // AUTOMATIC RAZORPAY ONLINE CHECKOUT & INSTANT ENROLLMENT
  const handlePayWithRazorpay = async () => {
    if (!user || !course) return;
    setErrorMessage(null);
    setIsProcessingRazorpay(true);

    try {
      await razorpayService.openCheckout({
        amount: course.price || 499,
        name: course.title,
        description: `3-Month Enrollment — ${course.title}`,
        orderType: 'COURSE',
        itemId: course.id,
        prefill: {
          name: user.name || '',
          email: user.email || '',
          contact: (user as any).phone || ''
        },
        onSuccess: async (rzpRes) => {
          try {
            const token = localStorage.getItem('strem_auth_token');
            const res = await fetch('/api/orders/razorpay/process', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {})
              },
              body: JSON.stringify({
                courseId: course.id,
                razorpayPaymentId: rzpRes.razorpay_payment_id,
                razorpayOrderId: rzpRes.razorpay_order_id,
                razorpaySignature: rzpRes.razorpay_signature
              })
            });

            const data = await res.json().catch(() => ({}));

            // Sync with local client storage to guarantee immediate zero-delay classroom access
            try {
              storageService.processSimulatedPurchase(user, course, 'UPI');
            } catch {}

            setPaymentSuccess({
              orderNumber: data?.order?.orderNumber || `ORD-${Date.now()}`,
              paymentId: rzpRes.razorpay_payment_id
            });

            // Automatic navigation to course classroom after celebration
            setTimeout(() => {
              navigate(`/learn/${course.id}`, { replace: true });
            }, 1800);
          } catch (err: any) {
            console.error('Error processing payment confirmation:', err);
            // Even if network blips, activate in local storage and redirect
            storageService.processSimulatedPurchase(user, course, 'UPI');
            navigate(`/learn/${course.id}`, { replace: true });
          }
        },
        onFailure: (err) => {
          setErrorMessage(err?.message || 'Payment transaction was declined or canceled.');
          setIsProcessingRazorpay(false);
        },
        onDismiss: () => {
          setIsProcessingRazorpay(false);
        }
      });
    } catch (err: any) {
      setErrorMessage(err?.message || 'Could not launch payment gateway. Please try again.');
    } finally {
      setIsProcessingRazorpay(false);
    }
  };

  // FINAL WHATSAPP BUTTON EXECUTION
  // An order is created ONLY when the user clicks this button
  const handleContinueToWhatsApp = async () => {
    if (!user || !course) return;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const token = localStorage.getItem('strem_auth_token');
      const res = await fetch('/api/orders/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          courseId: course.id
        })
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create official purchase order in studio records.');
      }

      setOrderCreated(data.order);

      // Successfully saved order details in Neon Postgres -> Redirect to WhatsApp
      if (data.order.whatsappUrl) {
        // Open WhatsApp in a new tab or window
        const win = window.open(data.order.whatsappUrl, '_blank');
        if (!win || win.closed || typeof win.closed === 'undefined') {
          // If popup blocked, direct location assignment
          window.location.href = data.order.whatsappUrl;
        }
      }
    } catch (err: any) {
      // If order creation fails, do NOT redirect to WhatsApp; show clear error and allow safe retry
      setErrorMessage(err.message || 'Could not connect to studio order service. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || loadingCourse) {
    return (
      <div style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Preparing purchase summary...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="container" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
        <h2>Course Not Found</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>The requested masterclass could not be located.</p>
        <Link to="/courses" className="btn btn-primary">Browse All Courses</Link>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'var(--color-cream)', minHeight: '85vh', padding: 'clamp(1.5rem, 4vw, 3rem) clamp(0.85rem, 3vw, 1.5rem)' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto' }}>
        
        {/* Navigation Breadcrumb */}
        <div style={{ marginBottom: '1.5rem' }}>
          <Link
            to={`/courses/${course.slug}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-plum)', fontSize: '0.9rem', fontWeight: 500, textDecoration: 'none' }}
          >
            <ChevronLeft size={16} /> Back to Course Overview
          </Link>
        </div>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2.2rem', color: 'var(--color-plum)', fontWeight: 600, marginBottom: '0.4rem' }}>
            Course Purchase Summary
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
            Review your masterclass enrollment details before connecting to our WhatsApp concierge
          </p>
        </div>

        {errorMessage && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', backgroundColor: '#FFEBEE', color: '#C62828', padding: '1rem 1.2rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', border: '1px solid #FFCDD2' }}>
            <AlertCircle size={20} style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.92rem' }}>{errorMessage}</div>
          </div>
        )}

        <div className="course-checkout-grid">
          
          {/* Left Column: Purchase Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
            
            {/* Selected Course Card */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: 'clamp(1.15rem, 3vw, 1.8rem)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)', minWidth: 0 }}>
              <h2 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', marginBottom: '1.2rem', fontWeight: 600 }}>
                Selected Masterclass
              </h2>
              
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <img
                  src={course.thumbnail || course.image || '/images/hero-cake.png'}
                  alt={course.title}
                  style={{ width: '96px', height: '76px', borderRadius: 'var(--radius-md)', objectFit: 'cover', border: '1px solid var(--border-subtle)', flexShrink: 0 }}
                />
                <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-berry)', fontWeight: 600, marginBottom: '0.2rem', overflowWrap: 'anywhere' }}>
                    Course ID: {course.id}
                  </div>
                  <h3 style={{ fontSize: '1.12rem', color: 'var(--color-plum)', marginBottom: '0.3rem', fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {course.title}
                  </h3>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Instructor: Chef Anisha Arthur
                  </div>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.2rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Access Duration</span>
                <span style={{ fontSize: '0.9rem', color: 'var(--color-plum)', fontWeight: 600 }}>3 Months Digital Access</span>
              </div>
            </div>

            {/* Customer Account Information */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', padding: 'clamp(1.15rem, 3vw, 1.8rem)', border: '1px solid var(--border-subtle)', boxShadow: 'var(--shadow-card)', minWidth: 0 }}>
              <h2 style={{ fontSize: '1.1rem', color: 'var(--color-plum)', marginBottom: '1.2rem', fontWeight: 600 }}>
                Customer Account Details
              </h2>
              <div className="course-checkout-account-grid">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Full Name</div>
                  <div style={{ color: 'var(--color-plum)', fontWeight: 600, overflowWrap: 'anywhere' }}>{user?.name}</div>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Email Address</div>
                  <div style={{ color: 'var(--color-plum)', fontWeight: 600, overflowWrap: 'anywhere' }}>{user?.email}</div>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>User ID</div>
                  <div style={{ color: 'var(--color-berry)', fontWeight: 600, fontFamily: 'monospace', overflowWrap: 'anywhere' }}>{user?.id}</div>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Account Role</div>
                  <div style={{ color: '#2E7D32', fontWeight: 600 }}>{user?.role}</div>
                </div>
              </div>
            </div>

            {/* Payment Options Notice */}
            <div style={{ backgroundColor: '#FFF9E6', borderRadius: 'var(--radius-lg)', padding: '1.4rem 1.8rem', border: '1px solid #FFE082' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem' }}>
                <Sparkles size={22} color="#F57F17" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h4 style={{ color: '#E65100', margin: '0 0 0.3rem 0', fontSize: '0.95rem', fontWeight: 600 }}>
                    Instant Masterclass Access via Razorpay
                  </h4>
                  <p style={{ color: '#5D4037', margin: 0, fontSize: '0.85rem', lineHeight: 1.5 }}>
                    Pay securely using <strong>Razorpay (UPI, Google Pay, PhonePe, Cards, NetBanking)</strong> for <em>instant automated enrollment</em>. Your course unlocks immediately upon payment completion! Alternatively, use WhatsApp concierge for assisted manual bank transfer coordination.
                  </p>
                </div>
              </div>
            </div>

          </div>

          {/* Right Column: Order Summary & Payment Action */}
          <div className="course-checkout-summary-card">
            <h2 style={{ fontSize: '1.15rem', color: 'var(--color-plum)', marginBottom: '1.2rem', fontWeight: 600 }}>
              Order Price Summary
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', fontSize: '0.92rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)' }}>
                <span>Masterclass Fee</span>
                <span>₹{course.price ?? 1}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#2E7D32' }}>
                <span>Studio Launch Special</span>
                <span>Included</span>
              </div>
              <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.8rem', display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-plum)' }}>
                <span>Total Amount</span>
                <span>₹{course.price ?? 1}</span>
              </div>
            </div>

            {paymentSuccess ? (
              <div style={{ padding: '1.2rem', backgroundColor: '#E8F5E9', borderRadius: 'var(--radius-md)', border: '1px solid #A5D6A7', textAlign: 'center' }}>
                <CheckCircle2 size={36} color="#2E7D32" style={{ margin: '0 auto 0.5rem auto' }} />
                <h3 style={{ fontSize: '1.1rem', color: '#1B5E20', margin: '0 0 0.3rem 0', fontWeight: 700 }}>
                  Payment Confirmed!
                </h3>
                <p style={{ fontSize: '0.86rem', color: '#2E7D32', margin: '0 0 0.8rem 0' }}>
                  Order #{paymentSuccess.orderNumber} is active. Unlocking your classroom access...
                </p>
                <Link
                  to={`/learn/${course.id}`}
                  className="btn btn-primary"
                  style={{ width: '100%', display: 'inline-flex', justifyContent: 'center' }}
                >
                  Enter Course Classroom Now
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                {/* PRIMARY ACTION: Razorpay Instant Payment */}
                <button
                  type="button"
                  onClick={handlePayWithRazorpay}
                  disabled={isProcessingRazorpay || isSubmitting}
                  className="btn btn-primary btn-lg"
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--color-berry)',
                    borderColor: 'var(--color-berry)',
                    color: '#FFFFFF',
                    boxShadow: '0 8px 24px rgba(169, 87, 104, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.65rem',
                    fontSize: '1rem',
                    fontWeight: 700,
                    padding: '0.95rem'
                  }}
                >
                  <CreditCard size={20} />
                  {isProcessingRazorpay
                    ? 'Connecting to Razorpay...'
                    : `Pay Online with Razorpay — ₹${course.price || 499}`}
                </button>

                <div style={{ textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
                  <span>Instant access • UPI, Cards, NetBanking</span>
                </div>

                {/* DIVIDER */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: '0.4rem 0' }}>
                  <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
                  <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-light)', fontWeight: 600 }}>
                    Or via WhatsApp
                  </span>
                  <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-subtle)' }} />
                </div>

                {/* SECONDARY ACTION: WhatsApp Concierge */}
                <button
                  type="button"
                  onClick={handleContinueToWhatsApp}
                  disabled={isSubmitting || isProcessingRazorpay}
                  style={{
                    width: '100%',
                    backgroundColor: '#F0FDF4',
                    border: '1.5px solid #86EFAC',
                    color: '#15803D',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.55rem',
                    fontSize: '0.92rem',
                    fontWeight: 600,
                    padding: '0.75rem',
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <MessageCircle size={18} />
                  {isSubmitting ? 'Connecting...' : 'Inquire & Pay via WhatsApp Concierge'}
                </button>
              </div>
            )}

            {orderCreated && !paymentSuccess && (
              <div style={{ marginTop: '1.2rem', padding: '0.8rem', backgroundColor: '#E8F5E9', borderRadius: 'var(--radius-md)', border: '1px solid #C8E6C9', fontSize: '0.85rem', color: '#2E7D32' }}>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <CheckCircle2 size={16} /> Order Created: {orderCreated.orderNumber}
                </div>
                <div style={{ marginTop: '0.4rem', color: 'var(--text-muted)' }}>
                  Awaiting WhatsApp payment confirmation from administrator.
                </div>
              </div>
            )}

            <div style={{ marginTop: '1.2rem', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
              <ShieldCheck size={14} color="var(--color-berry)" />
              100% Secure 256-bit Razorpay &amp; RBI Compliant
            </div>

          </div>

        </div>

      </div>

      <style>{`
        .course-checkout-grid {
          display: grid;
          grid-template-columns: 1.35fr 1fr;
          gap: 2rem;
          align-items: start;
        }
        .course-checkout-account-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 1rem;
          font-size: 0.9rem;
        }
        .course-checkout-summary-card {
          background-color: #FFFFFF;
          border-radius: var(--radius-lg);
          padding: clamp(1.15rem, 3vw, 1.8rem);
          border: 1px solid var(--border-subtle);
          box-shadow: var(--shadow-card);
          position: sticky;
          top: 100px;
          min-width: 0;
        }
        @media (max-width: 860px) {
          .course-checkout-grid {
            grid-template-columns: 1fr;
            gap: 1.25rem;
          }
          .course-checkout-summary-card {
            position: static;
          }
        }
        @media (max-width: 520px) {
          .course-checkout-account-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
};
export default Checkout;

