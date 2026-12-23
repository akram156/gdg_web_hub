export default function Card({ as: Tag = 'section', className = '', children, ...rest }) {
  return (
    <Tag className={`rounded-card border border-line bg-surface ${className}`} {...rest}>
      {children}
    </Tag>
  );
}
