"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { Alert } from "@/components/ui";
import { DonorFields } from "@/components/donor-fields";
import { SubmitButton } from "@/components/submit-button";
import { formKey } from "@/lib/form";
import { quickCreateDonor } from "./actions";

export function QuickDonorForm({ cccd }: { cccd: string }) {
  const [state, action] = useActionState(quickCreateDonor, {});
  return (
    <form key={formKey(state)} action={action} className="grid gap-6">
      {state.message && <Alert variant="error">{state.message}</Alert>}
      <DonorFields values={state.values ?? { cccd }} errors={state.errors} />
      <div>
        <SubmitButton size="lg" pendingText="Đang tạo…">
          Tạo hồ sơ và tiếp tục <ArrowRight />
        </SubmitButton>
      </div>
    </form>
  );
}
