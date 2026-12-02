"use client";

import type { Gender } from "@prisma/client";
import { useActionState } from "react";
import { Alert, Card, CardContent } from "@/components/ui";
import { QuestionnaireFields } from "@/components/questionnaire-fields";
import { formKey, type FormState } from "@/lib/form";
import { StepButtons } from "./step-buttons";

export function QuestionnaireForm({
  action,
  gender,
  initial,
  pendingId,
  backHref,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  gender: Gender;
  initial: Record<string, string>;
  pendingId: string | null;
  backHref: string;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form key={formKey(state)} action={formAction}>
      {state.message && (
        <Alert variant="error" className="mb-4">
          {state.message}
        </Alert>
      )}
      {pendingId && <input type="hidden" name="pendingId" value={pendingId} />}
      <Card>
        <CardContent className="pt-5">
          <QuestionnaireFields gender={gender} values={state.values ?? initial} errors={state.errors} />
        </CardContent>
      </Card>
      <StepButtons backHref={backHref} />
    </form>
  );
}
