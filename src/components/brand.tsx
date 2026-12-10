import { Container } from 'lucide-react';

export default function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true"><Container size={20} /></span>
      DumpMap
    </span>
  );
}
