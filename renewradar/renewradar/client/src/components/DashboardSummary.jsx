import { formatCurrency } from '../utils/currencyUtils.js';
import { calculateDaysUntilRenewal } from '../utils/dateUtils.js';

export default function DashboardSummary({ monthlyTotal, items = [] }) {
  const overdueCount = items.filter((item) => calculateDaysUntilRenewal(item.nextRenewal) < 0).length;
  const dueSoonCount = items.filter((item) => {
    const days = calculateDaysUntilRenewal(item.nextRenewal);
    return days >= 0 && days <= 7;
  }).length;

  return (
    <section className="summary-grid" aria-label="Subscription summary">
      <article className="summary-card summary-card--spend">
        <div className="summary-card__topline">
          <span className="summary-card__label">MONTHLY SPEND</span>
          <span className="summary-card__icon" aria-hidden="true">
            ₹
          </span>
        </div>
        <p className="summary-card__value">{formatCurrency(monthlyTotal)}</p>
        <p className="summary-card__caption">per month · recurring costs</p>
        <span className="summary-card__sparkle" aria-hidden="true">
          ✦
        </span>
      </article>
      <article className="summary-card summary-card--active">
        <div className="summary-card__topline">
          <span className="summary-card__label">ACTIVE SERVICES</span>
          <span className="summary-card__icon" aria-hidden="true">
            ↗
          </span>
        </div>
        <p className="summary-card__value">{items.length}</p>
        <p className="summary-card__caption">Subscriptions you’re tracking</p>
      </article>
      <article className="summary-card summary-card--soon">
        <div className="summary-card__topline">
          <span className="summary-card__label">DUE IN 7 DAYS</span>
          <span className="summary-card__icon" aria-hidden="true">
            ◷
          </span>
        </div>
        <p className="summary-card__value">{dueSoonCount}</p>
        <p className="summary-card__caption">
          {dueSoonCount === 1 ? 'Renewal coming up' : 'Renewals coming up'}
        </p>
      </article>
      <article className="summary-card summary-card--overdue">
        <div className="summary-card__topline">
          <span className="summary-card__label">OVERDUE</span>
          <span className="summary-card__icon" aria-hidden="true">
            !
          </span>
        </div>
        <p className="summary-card__value">{overdueCount}</p>
        <p className="summary-card__caption">
          {overdueCount === 1 ? 'Needs your attention' : 'Past renewal date'}
        </p>
      </article>
    </section>
  );
}
