import React, { useMemo } from 'react';

const ChartsSection = ({ summary, transactions = [] }) => {
  const getCategoryColor = (category) => {
    const colors = {
      food: '#3b82f6',      // blue
      travel: '#f97316',    // orange
      medical: '#ef4444',   // red
      shopping: '#22c55e',  // green
      bills: '#a855f7',     // purple
      groceries: '#4ecdc4',
      entertainment: '#feca57',
      utilities: '#ff9ff3',
      healthcare: '#54a0ff',
      gas: '#5f27cd',
      financial: '#00d2d3',
      other: '#c8d6e5'
    };
    return colors[category] || colors.other;
  };

  const getCategoryEntries = () => {
    if (!summary?.categoryBreakdown) return [];
    return Object.entries(summary.categoryBreakdown)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(Math.abs(amount));
  };

  const getPercentage = (amount, total) => {
    if (total === 0) return 0;
    return Math.round((amount / total) * 100);
  };

  const totalSpending = summary?.totalSpent || 0;
  const categoryEntries = getCategoryEntries();

  // Build spending trend for last 6 months from transactions (sum of expenses per month)
  const spendingTrendData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: `${d.getFullYear()}-${d.getMonth() + 1}`, label: d.toLocaleString('en-US', { month: 'short' }), amount: 0 });
    }
    const map = new Map(months.map(m => [m.key, m]));
    transactions.forEach(t => {
      if (!t?.date || typeof t?.amount !== 'number') return;
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      if (map.has(key) && t.amount < 0) {
        map.get(key).amount += Math.abs(t.amount);
      }
    });
    return months;
  }, [transactions]);

  return (
    <div className="charts-section">
      {/* Expense Categories Pie Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <div className="chart-title">Expense Categories</div>
          <select className="chart-filter">
            <option>This Month</option>
            <option>Last Month</option>
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
          {/* Simple Pie Chart Representation */}
          <div style={{ position: 'relative', width: '120px', height: '120px' }}>
            <div
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                background: `conic-gradient(
                  ${categoryEntries.map((entry, index) => {
                    const [category, amount] = entry;
                    const percentage = getPercentage(amount, totalSpending);
                    const color = getCategoryColor(category);
                    return `${color} ${index === 0 ? 0 : categoryEntries.slice(0, index).reduce((sum, [,amt]) => sum + getPercentage(amt, totalSpending), 0)}% ${categoryEntries.slice(0, index + 1).reduce((sum, [,amt]) => sum + getPercentage(amt, totalSpending), 0)}%`;
                  }).join(', ')}
                )`
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                background: 'white',
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: '600',
                color: '#1a202c'
              }}
            >
              Total
            </div>
          </div>
          
          {/* Legend */}
          <div style={{ flex: 1 }}>
            {categoryEntries.map(([category, amount]) => (
              <div key={category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: getCategoryColor(category)
                    }}
                  />
                  <span style={{ fontSize: '14px', textTransform: 'capitalize', color: '#64748b' }}>
                    {category}
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {getPercentage(amount, totalSpending)}%
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: '#1a202c' }}>
                    {formatCurrency(amount)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Spending Trend Line Chart */}
      <div className="chart-card">
        <div className="chart-header">
          <div className="chart-title">Spending Trend</div>
          <select className="chart-filter">
            <option>Last 6 months</option>
            <option>Last year</option>
          </select>
        </div>
        <div style={{ height: '200px', position: 'relative', padding: '20px 0' }}>
          <svg width="100%" height="100%" viewBox="0 0 400 160">
            {/* Grid lines */}
            {[0, 1, 2, 3, 4].map(i => (
              <line
                key={i}
                x1="40"
                y1={40 + i * 25}
                x2="360"
                y2={40 + i * 25}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
            ))}
            
            {/* Line chart */}
            <polyline
              fill="none"
              stroke="#3b82f6"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={spendingTrendData.map((item, index) => {
                const x = 60 + (index * 50);
                const maxAmount = Math.max(1, ...spendingTrendData.map(i => i.amount));
                const y = 140 - ((item.amount / maxAmount)) * 80;
                return `${x},${y}`;
              }).join(' ')}
            />
            
            {/* Data points */}
            {spendingTrendData.map((item, index) => {
              const x = 60 + (index * 50);
              const maxAmount = Math.max(1, ...spendingTrendData.map(i => i.amount));
              const y = 140 - ((item.amount / maxAmount)) * 80;
              return (
                <circle
                  key={index}
                  cx={x}
                  cy={y}
                  r="4"
                  fill="#3b82f6"
                  stroke="white"
                  strokeWidth="2"
                />
              );
            })}
            
            {/* X-axis labels */}
            {spendingTrendData.map((item, index) => (
              <text
                key={index}
                x={60 + (index * 50)}
                y="155"
                textAnchor="middle"
                fontSize="12"
                fill="#64748b"
              >
                {item.label}
              </text>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
};

export default ChartsSection;
