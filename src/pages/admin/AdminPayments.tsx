import React, { useState, useEffect, useCallback, useRef } from 'react';
import { storageService } from '../../services/storage';
import {
  Search,
  RefreshCw,
  CreditCard,
  BookOpen,
  Package,
  Gift,
  MapPin,
  Phone,
  Mail,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface PaymentItem {
  name: string;
  variant?: string | null;
  quantity: number;
  lineTotal: number;
}

interface UnifiedPaymentRow {
  order_id: string;
  order_number: string;
  order_type: 'COURSE' | 'PRODUCT' | 'HAMPER' | string;
  order_status: string;
  amount: number;
  payment_method: string;
  payment_status: string;
  payment_id?: string | null;
  confirmed_at?: string | null;
  created_at: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address?: any;
  hamper_details?: any;
  course_title?: string | null;
  items?: PaymentItem[];
}

function formatAddress(row: UnifiedPaymentRow): string {
  if (row.order_type === 'COURSE') {
    return 'Digital Access (Online Classroom)';
  }
  const addr = row.shipping_address;
  if (!addr || typeof addr !== 'object') return 'Address not recorded';
  const parts = [
    addr.streetAddress,
    addr.apartment,
    addr.city,
    addr.state,
    addr.pincode
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Address not recorded';
}

function formatPaymentMethod(method: string): string {
  const m = String(method || '').toUpperCase();
  if (m === 'RAZORPAY') return 'Razorpay Online';
  if (m === 'COD') return 'Cash on Delivery (COD)';
  if (m === 'WHATSAPP_MANUAL') return 'WhatsApp Concierge';
  return method || 'Online';
}

function getPaymentStatusBadge(paymentStatus: string, orderStatus: string) {
  const ps = String(paymentStatus || '').toUpperCase();
  const os = String(orderStatus || '').toUpperCase();

  if (ps === 'PAID' || ps === 'CONFIRMED' || ps === 'COLLECTED' || ps === 'SUCCESSFUL' || os === 'COMPLETED') {
    return { label: ps === 'COLLECTED' ? 'Paid / Collected' : 'Paid / Confirmed', bg: '#E8F5E9', color: '#2E7D32', icon: <CheckCircle2 size={13} /> };
  }
  if (ps === 'REFUNDED' || os === 'REFUNDED') {
    return { label: 'Refunded', bg: '#E3F2FD', color: '#1565C0', icon: <AlertCircle size={13} /> };
  }
  if (os === 'CANCELLED' || ps === 'CANCELLED' || ps === 'FAILED') {
    return { label: 'Cancelled / Failed', bg: '#FFEBEE', color: '#C62828', icon: <AlertCircle size={13} /> };
  }
  if (ps === 'PENDING_COD') {
    return { label: 'COD Pending Collection', bg: '#FFF8E1', color: '#E65100', icon: <Clock size={13} /> };
  }
  return { label: ps || 'Pending', bg: '#FFF3E0', color: '#EF6C00', icon: <Clock size={13} /> };
}

export const AdminPayments: React.FC = () => {
  const [rows, setRows] = useState<UnifiedPaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'COURSE' | 'PRODUCT' | 'HAMPER'>('ALL');
  const [isDragging, setIsDragging] = useState(false);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; scrollLeft: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0
  });

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tableScrollRef.current || e.button !== 0) return;
    dragStateRef.current = {
      active: true,
      startX: e.pageX - tableScrollRef.current.offsetLeft,
      scrollLeft: tableScrollRef.current.scrollLeft
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !tableScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - tableScrollRef.current.offsetLeft;
    const walk = (x - dragStateRef.current.startX) * 1.35;
    tableScrollRef.current.scrollLeft = dragStateRef.current.scrollLeft - walk;
  };

  const stopDragging = () => {
    if (dragStateRef.current.active) {
      dragStateRef.current.active = false;
      setIsDragging(false);
    }
  };

  const scrollTableBy = (delta: number) => {
    tableScrollRef.current?.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('strem_auth_token');
      const res = await fetch('/api/admin/payments', {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to load live payment ledger.');
      }
      setRows(Array.isArray(data.payments) ? data.payments : []);
    } catch (err: any) {
      // Fallback to local simulated payments only if backend is unreachable
      const localPayments = storageService.getPayments().map((p) => ({
        order_id: p.orderId,
        order_number: p.transactionReference,
        order_type: 'COURSE',
        order_status: p.status === 'successful' ? 'COMPLETED' : 'PENDING',
        amount: p.amount,
        payment_method: p.provider === 'Razorpay' ? 'RAZORPAY' : p.paymentMethod,
        payment_status: p.status === 'successful' ? 'PAID' : 'PENDING',
        payment_id: p.id,
        created_at: p.createdAt,
        customer_name: p.userName,
        customer_email: '',
        customer_phone: '',
        course_title: p.courseTitle,
        items: [{ name: p.courseTitle, quantity: 1, lineTotal: p.amount }]
      }));
      setRows(localPayments);
      setError(err?.message ? `Live DB unavailable (${err.message}). Showing local fallback.` : null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const filtered = rows.filter((r) => {
    if (typeFilter !== 'ALL' && String(r.order_type).toUpperCase() !== typeFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const itemNames = (r.items || []).map((i) => i.name).join(' ').toLowerCase();
    const addrStr = formatAddress(r).toLowerCase();
    return (
      String(r.order_number || '').toLowerCase().includes(q) ||
      String(r.payment_id || '').toLowerCase().includes(q) ||
      String(r.customer_name || '').toLowerCase().includes(q) ||
      String(r.customer_email || '').toLowerCase().includes(q) ||
      String(r.customer_phone || '').toLowerCase().includes(q) ||
      String(r.course_title || '').toLowerCase().includes(q) ||
      itemNames.includes(q) ||
      addrStr.includes(q)
    );
  });

  const paidRows = rows.filter((r) => {
    const ps = String(r.payment_status || '').toUpperCase();
    const os = String(r.order_status || '').toUpperCase();
    return ps === 'PAID' || ps === 'CONFIRMED' || ps === 'COLLECTED' || ps === 'SUCCESSFUL' || os === 'COMPLETED';
  });

  const totalCollected = paidRows.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const pendingCount = rows.length - paidRows.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', color: 'var(--color-plum)', fontWeight: 600, margin: 0 }}>
            Complete Payment &amp; Order Ledger
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '0.3rem 0 0 0' }}>
            Live transactions across Courses, Physical Products, and Gift Hampers — customer details, items, delivery address, method &amp; status.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchPayments}
          disabled={loading}
          className="btn btn-secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <RefreshCw size={15} /> {loading ? 'Refreshing...' : 'Refresh Ledger'}
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', backgroundColor: '#FFF3E0', border: '1px solid #FFE0B2', color: '#E65100', fontSize: '0.86rem' }}>
          {error}
        </div>
      )}

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <div style={{ backgroundColor: '#FFF', padding: '1.2rem 1.4rem', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Confirmed Revenue</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#2E7D32', marginTop: '0.25rem' }}>
            ₹{totalCollected.toLocaleString('en-IN')}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{paidRows.length} paid orders</div>
        </div>

        <div style={{ backgroundColor: '#FFF', padding: '1.2rem 1.4rem', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Total Transactions</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--color-plum)', marginTop: '0.25rem' }}>
            {rows.length}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {rows.filter(r => r.order_type === 'COURSE').length} Courses &bull; {rows.filter(r => r.order_type === 'PRODUCT').length} Products &bull; {rows.filter(r => r.order_type === 'HAMPER').length} Hampers
          </div>
        </div>

        <div style={{ backgroundColor: '#FFF', padding: '1.2rem 1.4rem', borderRadius: '14px', border: '1px solid var(--border-subtle)' }}>
          <div style={{ fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Pending / COD</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 700, color: '#E65100', marginTop: '0.25rem' }}>
            {pendingCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Awaiting COD or confirmation</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {(['ALL', 'COURSE', 'PRODUCT', 'HAMPER'] as const).map((tab) => {
            const active = typeFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setTypeFilter(tab)}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '999px',
                  border: active ? '1px solid var(--color-berry)' : '1px solid var(--border-subtle)',
                  backgroundColor: active ? 'var(--color-berry)' : '#FFFFFF',
                  color: active ? '#FFFFFF' : 'var(--color-plum)',
                  fontWeight: 600,
                  fontSize: '0.84rem',
                  cursor: 'pointer'
                }}
              >
                {tab === 'ALL' ? 'All Payments' : tab === 'COURSE' ? 'Courses' : tab === 'PRODUCT' ? 'Products' : 'Gift Hampers'}
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
          <input
            type="text"
            placeholder="Search name, order ID, item, address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field"
            style={{ padding: '0.55rem 0.75rem 0.55rem 2.5rem' }}
          />
          <Search size={16} color="var(--text-light)" style={{ position: 'absolute', left: '0.9rem', top: '50%', transform: 'translateY(-50%)' }} />
        </div>
      </div>

      {/* Ledger Table */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
        {/* Top Swipe / Drag Controls Bar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 1rem', backgroundColor: '#FFF9F8', borderBottom: '1px solid var(--border-subtle)', gap: '0.75rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 500 }}>
            Tip: Click &amp; drag anywhere on the table (or swipe left/right on mobile) to view all columns.
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <button
              type="button"
              onClick={() => scrollTableBy(-320)}
              aria-label="Scroll table left"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: '#FFFFFF',
                color: 'var(--color-plum)',
                cursor: 'pointer'
              }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollTableBy(320)}
              aria-label="Scroll table right"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                border: '1px solid var(--border-subtle)',
                backgroundColor: '#FFFFFF',
                color: 'var(--color-plum)',
                cursor: 'pointer'
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div
          ref={tableScrollRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          style={{
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            touchAction: 'pan-x pan-y',
            overscrollBehaviorX: 'contain',
            cursor: isDragging ? 'grabbing' : 'grab',
            userSelect: isDragging ? 'none' : 'auto'
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
            <thead>
              <tr style={{ backgroundColor: 'var(--color-cream)', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>
                <th style={{ padding: '0.95rem 1rem' }}>Order / Txn ID</th>
                <th style={{ padding: '0.95rem 1rem' }}>Customer (Who)</th>
                <th style={{ padding: '0.95rem 1rem' }}>Type &amp; Purchased Items (What)</th>
                <th style={{ padding: '0.95rem 1rem' }}>Delivery Address</th>
                <th style={{ padding: '0.95rem 1rem' }}>Payment Method</th>
                <th style={{ padding: '0.95rem 1rem' }}>Amount</th>
                <th style={{ padding: '0.95rem 1rem' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    Loading live payment records...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                    No matching payment records found.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => {
                  const statusBadge = getPaymentStatusBadge(row.payment_status, row.order_status);
                  const items = Array.isArray(row.items) && row.items.length > 0
                    ? row.items
                    : row.course_title
                      ? [{ name: row.course_title, quantity: 1, lineTotal: row.amount }]
                      : [];
                  const typeLabel = String(row.order_type || 'COURSE').toUpperCase();

                  return (
                    <tr key={row.order_id} style={{ borderBottom: '1px solid #FAF0F2', verticalAlign: 'top' }}>
                      <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--color-plum)' }}>
                          {row.order_number}
                        </div>
                        {row.payment_id && (
                          <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', color: 'var(--text-light)', marginTop: '0.2rem' }}>
                            {row.payment_id}
                          </div>
                        )}
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                          {new Date(row.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                        </div>
                      </td>

                      <td style={{ padding: '1rem', minWidth: '175px' }}>
                        <div style={{ fontWeight: 700, color: 'var(--color-plum)' }}>{row.customer_name}</div>
                        {row.customer_email && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.2rem' }}>
                            <Mail size={12} /> {row.customer_email}
                          </div>
                        )}
                        {row.customer_phone && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.15rem' }}>
                            <Phone size={12} /> {row.customer_phone}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '1rem', minWidth: '220px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            padding: '0.18rem 0.55rem',
                            borderRadius: '999px',
                            marginBottom: '0.4rem',
                            backgroundColor: typeLabel === 'COURSE' ? '#F3E5F5' : typeLabel === 'HAMPER' ? '#FFF3E0' : '#E8F5E9',
                            color: typeLabel === 'COURSE' ? '#6A1B9A' : typeLabel === 'HAMPER' ? '#E65100' : '#2E7D32'
                          }}
                        >
                          {typeLabel === 'COURSE' ? <BookOpen size={11} /> : typeLabel === 'HAMPER' ? <Gift size={11} /> : <Package size={11} />}
                          {typeLabel}
                        </span>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                          {items.map((it, idx) => (
                            <div key={idx} style={{ fontSize: '0.82rem', color: 'var(--color-plum)', fontWeight: 600 }}>
                              {it.name}
                              {it.variant ? <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}> ({it.variant})</span> : null}
                              {it.quantity > 1 ? <span style={{ color: 'var(--color-berry)' }}> × {it.quantity}</span> : null}
                            </div>
                          ))}
                          {row.hamper_details?.occasion && (
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                              Occasion: {row.hamper_details.occasion}
                            </div>
                          )}
                        </div>
                      </td>

                      <td style={{ padding: '1rem', minWidth: '210px', maxWidth: '280px' }}>
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.35rem', fontSize: '0.8rem', color: row.order_type === 'COURSE' ? 'var(--text-muted)' : 'var(--color-plum)', lineHeight: 1.45 }}>
                          <MapPin size={13} color="var(--color-berry)" style={{ flexShrink: 0, marginTop: '3px' }} />
                          <span>{formatAddress(row)}</span>
                        </div>
                      </td>

                      <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600, color: 'var(--color-plum)' }}>
                          <CreditCard size={14} color="var(--color-berry)" />
                          <span>{formatPaymentMethod(row.payment_method)}</span>
                        </div>
                      </td>

                      <td style={{ padding: '1rem', fontWeight: 700, fontSize: '0.96rem', color: 'var(--color-plum)', whiteSpace: 'nowrap' }}>
                        ₹{Number(row.amount || 0).toLocaleString('en-IN')}
                      </td>

                      <td style={{ padding: '1rem', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.7rem',
                            borderRadius: '999px',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            backgroundColor: statusBadge.bg,
                            color: statusBadge.color
                          }}
                        >
                          {statusBadge.icon}
                          {statusBadge.label}
                        </span>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                          Order: {row.order_status}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
