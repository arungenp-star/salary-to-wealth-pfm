import React from 'react';
import { formatCompactINR } from '../engine/calculations';

interface BarSeriesItem {
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

export const WealthBarChart: React.FC<{
  items: BarSeriesItem[];
  height?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
}> = ({ items, height = 210, primaryLabel = 'Projected', secondaryLabel }) => {
  const maxVal = Math.max(
    1,
    ...items.map((i) => Math.max(i.value, i.secondaryValue ?? 0))
  );

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 10,
          height,
          paddingTop: 20,
          borderBottom: '1px solid var(--border)',
        }}
      >
        {items.map((item) => {
          const h1 = Math.max(4, Math.round((item.value / maxVal) * (height - 40)));
          const h2 =
            item.secondaryValue !== undefined
              ? Math.max(4, Math.round((item.secondaryValue / maxVal) * (height - 40)))
              : 0;
          return (
            <div
              key={item.label}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                minWidth: 0,
              }}
              title={`${item.label}: ${formatCompactINR(item.value)}`}
            >
              <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                {formatCompactINR(item.value)}
              </span>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, width: '100%', justifyContent: 'center' }}>
                <div
                  style={{
                    width: item.secondaryValue !== undefined ? '42%' : '62%',
                    maxWidth: 34,
                    height: h1,
                    background: item.color ?? '#2563eb',
                    borderRadius: '6px 6px 0 0',
                    transition: 'height 0.25s ease',
                  }}
                />
                {item.secondaryValue !== undefined && (
                  <div
                    style={{
                      width: '42%',
                      maxWidth: 34,
                      height: h2,
                      background: '#94a3b8',
                      borderRadius: '6px 6px 0 0',
                      transition: 'height 0.25s ease',
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
        {items.map((item) => (
          <div
            key={item.label}
            style={{
              flex: 1,
              textAlign: 'center',
              fontSize: 11,
              color: 'var(--text-muted)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
      {secondaryLabel && (
        <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: '#2563eb', display: 'inline-block' }} />
            {primaryLabel}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: '#94a3b8', display: 'inline-block' }} />
            {secondaryLabel}
          </span>
        </div>
      )}
    </div>
  );
};
