import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Check } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { isValidUpiId, normalizeUpiId } from '@/lib/upi';

interface UPIInputProps {
  upiId: string;
  onSave: (upiId: string) => void;
}

export const UPIInput = ({ upiId, onSave }: UPIInputProps) => {
  const [inputValue, setInputValue] = useState(upiId);
  const [syncedUpiId, setSyncedUpiId] = useState(upiId);

  if (upiId !== syncedUpiId) {
    setSyncedUpiId(upiId);
    setInputValue(upiId);
  }

  const handleSave = () => {
    const normalized = normalizeUpiId(inputValue);
    if (!isValidUpiId(normalized)) {
      toast({
        title: 'Invalid UPI ID',
        description: 'Enter a UPI ID in the form name@bank',
        variant: 'destructive',
      });
      return;
    }
    onSave(normalized);
    toast({
      title: 'UPI ID Saved',
      description: 'Your UPI ID has been saved successfully',
    });
  };

  return (
    <div className="w-full max-w-sm border border-border rounded-xl bg-card p-5">
      <h3 className="text-center font-semibold text-foreground mb-4">Enter UPI ID</h3>
      <Label htmlFor="upi-id" className="sr-only">
        UPI ID
      </Label>
      <Input
        id="upi-id"
        type="text"
        placeholder="yourname@upi"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        className="mb-3 text-center"
        autoComplete="off"
      />
      <Button
        onClick={handleSave}
        className="w-full gap-2 bg-muted-foreground hover:bg-muted-foreground/80"
      >
        <Check className="w-4 h-4" />
        Save UPI ID
      </Button>
    </div>
  );
};
