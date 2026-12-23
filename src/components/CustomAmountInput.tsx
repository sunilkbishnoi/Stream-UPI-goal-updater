import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { isValidDonationAmount, parseWholeRupeeAmount } from '@/lib/amounts';

interface CustomAmountInputProps {
  onAdd: (amount: number) => void;
}

export const CustomAmountInput = ({ onAdd }: CustomAmountInputProps) => {
  const [amount, setAmount] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = parseWholeRupeeAmount(amount);

    if (value === null || !isValidDonationAmount(value)) {
      toast({
        title: 'Invalid amount',
        description: 'Enter a whole rupee amount of at least ₹10',
        variant: 'destructive',
      });
      return;
    }

    onAdd(value);
    setAmount('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 w-full max-w-sm">
      <Label htmlFor="custom-amount">Custom amount</Label>
      <div className="flex gap-2">
        <Input
          id="custom-amount"
          type="text"
          inputMode="numeric"
          placeholder="Custom amount (min ₹10)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="flex-1 h-10"
        />
        <Button type="submit" size="icon" className="h-10 w-10" aria-label="Add custom amount">
          <Plus className="w-4 h-4" />
        </Button>
      </div>
    </form>
  );
};
