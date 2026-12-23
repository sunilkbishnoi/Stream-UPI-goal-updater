import { Button } from '@/components/ui/button';

interface AmountButtonsProps {
  onAdd: (amount: number) => void;
}

const QUICK_AMOUNTS = [10, 100, 200, 500, 1000];

export const AmountButtons = ({ onAdd }: AmountButtonsProps) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 w-full max-w-sm">
      {QUICK_AMOUNTS.map((amount) => (
        <Button
          key={amount}
          variant="amount"
          size="amount"
          onClick={() => onAdd(amount)}
          aria-label={`Add ₹${amount} to the goal`}
          className="w-full mx-0 px-2 py-[10px] text-center"
        >
          ₹{amount}
        </Button>
      ))}
    </div>
  );
};
