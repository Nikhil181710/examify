
import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { format } from 'date-fns';

interface TimelineData {
  timestamp: number;
  score: number;
}

interface IntegrityTimelineProps {
  data: TimelineData[];
}

export const IntegrityTimeline: React.FC<IntegrityTimelineProps> = ({ data }) => {
  const chartData = data.length > 0 ? data : [{ timestamp: Date.now(), score: 100 }];
  
  return (
    <div className="h-32 w-full bg-zinc-50/50 rounded-2xl border border-zinc-100 p-2">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" vertical={false} />
          <XAxis 
            dataKey="timestamp" 
            hide 
          />
          <YAxis 
            hide
            domain={[0, 100]} 
          />
          <Tooltip 
            contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #e4e4e7', borderRadius: '12px', fontSize: '10px', color: '#18181b', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
            labelFormatter={(label) => format(new Date(label), 'HH:mm:ss')}
            itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
          />
          <Line 
            type="stepAfter" 
            dataKey="score" 
            stroke="#10b981" 
            strokeWidth={2} 
            dot={false} 
            animationDuration={1000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
