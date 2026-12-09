import { ResponsiveContainer, Sankey, Tooltip, Layer, Rectangle } from 'recharts';
import CardHeader from '@/components/ui/CardHeader';
import { CardSkeleton } from '@/components/ui/Skeleton';

const SOURCE_COLORS = {
  WEBSITE: '#9AA3A6',
  WALK_IN: '#8FA7A8',
  REFERRAL: '#B5BDBF',
  SOCIAL: '#C9CFD1',
};

function Node({ x, y, width, height, index, payload, containerWidth }) {
  const isSource = payload.kind === 'source';
  const color = isSource ? (SOURCE_COLORS[payload.key?.replace('s_', '')] || '#C9CFD1') : '#E8ECED';
  const textColor = isSource ? '#FFFFFF' : '#374151';
  return (
    <Layer key={`node-${index}`}>
      <Rectangle x={x} y={y} width={width} height={height} fill={color} radius={[6, 6, 6, 6]} />
      {height > 18 && width > 30 && (
        <text
          x={x + (isSource ? 10 : width / 2)}
          y={y + height / 2}
          textAnchor={isSource ? 'start' : 'middle'}
          dominantBaseline="middle"
          fontSize={11}
          fill={textColor}
          fontFamily="Inter, sans-serif"
        >
          {payload.name}
        </text>
      )}
    </Layer>
  );
}

function Link(props) {
  const { sourceX, targetX, sourceY, targetY, sourceControlX, targetControlX, linkWidth, index, payload } = props;
  const isDominant = payload?.sourceKey === 'WALK_IN' && (payload?.targetKey === 'SOLD' || payload?.targetKey === 'TEST_DRIVE');
  const fill = isDominant ? '#7FB8BA' : '#D9DEDF';
  return (
    <Layer key={`link-${index}`}>
      <path
        d={`M${sourceX},${sourceY + linkWidth / 2} C${sourceControlX},${sourceY + linkWidth / 2} ${targetControlX},${targetY + linkWidth / 2} ${targetX},${targetY + linkWidth / 2} L${targetX},${targetY - linkWidth / 2} C${targetControlX},${targetY - linkWidth / 2} ${sourceControlX},${sourceY - linkWidth / 2} ${sourceX},${sourceY - linkWidth / 2} Z`}
        fill={fill}
        fillOpacity={isDominant ? 0.7 : 0.55}
        stroke="none"
      />
    </Layer>
  );
}

export default function LeadFlowCard({ data, loading }) {
  if (loading) return <CardSkeleton lines={6} />;
  const nodes = data?.nodes || [];
  const links = data?.links || [];
  const hasData = nodes.length > 0 && links.length > 0;

  // Recharts Sankey expects source/target as indexes.
  const sankeyData = { nodes: nodes.map((n) => ({ ...n })), links: links.map((l) => ({ ...l })) };

  const legend = [
    { label: 'Website', color: '#9AA3A6' },
    { label: 'Walk-in', color: '#8FA7A8' },
    { label: 'Referral', color: '#B5BDBF' },
    { label: 'Social', color: '#C9CFD1' },
  ];

  return (
    <div className="card card-pad h-full">
      <CardHeader title="Lead Flow" actionLabel="This month" />
      <div className="flex items-center gap-4 mb-4 flex-wrap">
        {legend.map((l) => (
          <div key={l.label} className="flex items-center gap-2 text-[12px] text-foreground-subtle">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: l.color }} />
            {l.label}
          </div>
        ))}
      </div>
      <div className="h-[320px] w-full">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <Sankey
              data={sankeyData}
              nodePadding={18}
              nodeWidth={10}
              margin={{ left: 10, right: 90, top: 10, bottom: 10 }}
              link={<Link />}
              node={<Node />}
            >
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid #E5E7E8', boxShadow: '0 1px 2px rgba(0,0,0,0.04)', fontSize: 12 }}
                formatter={(value, name, props) => {
                  const p = props?.payload;
                  if (p?.source?.name && p?.target?.name) return [value, `${p.source.name} → ${p.target.name}`];
                  return [value, name];
                }}
              />
            </Sankey>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-sm text-foreground-subtle">No lead data yet.</div>
        )}
      </div>
      {/* Right-side outcome labels hint */}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-foreground-subtle">
        <span className="font-medium text-foreground-muted">Outcomes:</span>
        {['Test drive', 'Sold', 'Financing', 'Follow-up', 'Lost'].map((o) => <span key={o}>{o}</span>)}
      </div>
    </div>
  );
}
