import { redirect } from "next/navigation";
import { getEditableDonation, resumeStep } from "../data";

/** /admin/intake/[id] → mở đúng bước đang nhập dở. */
export default async function ResumeIntake({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { donation } = await getEditableDonation(id);
  redirect(`/admin/intake/${id}/${resumeStep(donation.currentStep)}`);
}
