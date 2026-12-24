import { Minus, Plus } from 'lucide-react';
import { MAX_QTY } from '@/lib/cart';

interface Props {
  value: number;
  onChange: (v: number) => void;
  label: string;
  min?: number;
}

export default function Quantity({ value, onChange, label, min = 1 }: Props) {
  return (
    <div className="qty" role="group" aria-label={`Quantity of ${label}`}>
      <button onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`One less ${label}`}>
        <Minus size={15} aria-hidden />
      </button>
      <output aria-live="polite">{value}</output>
      <button onClick={() => onChange(value + 1)} disabled={value >= MAX_QTY} aria-label={`One more ${label}`}>
        <Plus size={15} aria-hidden />
      </button>
    </div>
  );
}
