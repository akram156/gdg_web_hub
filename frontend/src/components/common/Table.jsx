export function Table({ children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left text-sm">{children}</table>
    </div>
  );
}
export const THead = ({ children }) => <thead className="border-b border-line bg-sunken/60 text-xs font-medium text-muted">{children}</thead>;
export const Th = ({ children, className = '' }) => <th scope="col" className={`px-4 py-2.5 font-medium ${className}`}>{children}</th>;
export const TBody = ({ children }) => <tbody className="divide-y divide-line">{children}</tbody>;
export const Td = ({ children, className = '' }) => <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
