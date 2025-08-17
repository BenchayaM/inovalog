"use client"

interface PageBreakProps {
  before?: boolean;
  after?: boolean;
  className?: string;
}

export default function PageBreak({ before = false, after = false, className = "" }: PageBreakProps) {
  const style: React.CSSProperties = {
    pageBreakBefore: before ? 'always' : 'auto',
    pageBreakAfter: after ? 'always' : 'auto',
    breakBefore: before ? 'page' : 'auto',
    breakAfter: after ? 'page' : 'auto',
  };

  return <div className={className} style={style} />;
} 