import { formatCurrency } from '../utils/currencyUtils.js';

export default function DashboardSummary({ monthlyTotal }) {
  return (
    <p className="total">
      {formatCurrency(monthlyTotal)} <span>per month</span>
    </p>
  );
}
