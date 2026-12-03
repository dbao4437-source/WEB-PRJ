import { BookOpen, CircleDollarSign, Clock3, CreditCard, Layers3, Wallet } from 'lucide-react';

type PaymentStats = {
  totalEnrollments: number;
  paidCount: number;
  unpaidCount: number;
  awaitingPaymentConfirmationCount: number;
  totalRevenue: number;
  totalTutorPayout: number;
  tuitionAfterPayouts: number;
};

const formatVnd = (amount?: number) => amount === undefined ? '—' : `${amount.toLocaleString('vi-VN')} ₫`;

export default function AdminPaymentStats({ stats }: { stats: PaymentStats | undefined }) {
  const amounts = [
    {
      label: 'Học phí đã thu',
      value: formatVnd(stats?.totalRevenue),
      tone: 'revenue',
      icon: CircleDollarSign,
    },
    {
      label: 'Lương đã trả',
      value: formatVnd(stats?.totalTutorPayout),
      tone: 'paid',
      icon: Wallet,
    },
    {
      label: 'Học phí sau trả lương',
      value: formatVnd(stats?.tuitionAfterPayouts),
      tone: 'courses',
      icon: CircleDollarSign,
    },
  ];
  const courses = [
    {
      label: 'Chờ xác nhận',
      value: stats?.awaitingPaymentConfirmationCount ?? '—',
      tone: 'waiting',
      icon: Clock3,
    },
    {
      label: 'Đã trả qua QR trung tâm',
      value: stats?.paidCount ?? '—',
      tone: 'paid',
      icon: CreditCard,
    },
    {
      label: 'Chưa thanh toán',
      value: stats?.unpaidCount ?? '—',
      tone: 'unpaid',
      icon: BookOpen,
    },
    {
      label: 'Tổng khóa học',
      value: stats?.totalEnrollments ?? '—',
      tone: 'courses',
      icon: Layers3,
    },
  ];

  return (
    <section className="admin-panel admin-payment-panel">
      <div className="admin-panel-heading admin-payment-heading"><h3>Thống kê học phí</h3></div>
      {[{ name: 'amounts', metrics: amounts }, { name: 'courses', metrics: courses }].map(({ name, metrics }) => (
        <div key={name} className={`admin-payment-metrics admin-payment-metrics-${name}`}>
          {metrics.map(({ label, value, tone, icon: Icon }) => (
            <article className={`admin-payment-metric ${tone}`} key={label}>
              <div className="admin-payment-metric-top">
                <span>{label}</span>
                <span className="admin-payment-metric-icon"><Icon size={17} aria-hidden="true" /></span>
              </div>
              <strong>{value}</strong>
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}
