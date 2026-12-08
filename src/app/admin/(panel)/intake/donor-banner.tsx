import { RareBloodBadge } from "@/components/rare-blood-badge";
import Link from "next/link";
import type { Donor } from "@prisma/client";
import { UserRound } from "lucide-react";
import { ageFromDob } from "@/lib/dates";
import { GENDER_LABEL, bloodLabel } from "@/lib/labels";

/** Dải thông tin người hiến hiển thị ở đầu các bước 2–5. */
export function DonorBanner({ donor, extra }: { donor: Donor; extra?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border bg-card px-5 py-3 text-sm shadow-sm">
      <div className="flex items-center gap-2">
        <UserRound className="size-4 text-primary" />
        <Link href={`/admin/donors/${donor.id}`} className="inline-block py-1.5 font-semibold hover:underline">
          {donor.fullName}
        </Link>
      </div>
      <span className="text-muted-foreground">
        CCCD <span className="font-medium text-foreground tabular-nums">{donor.cccd}</span>
      </span>
      <span className="text-muted-foreground">
        {ageFromDob(donor.dob)} tuổi · {GENDER_LABEL[donor.gender]}
      </span>
      <span className="text-muted-foreground">
        Nhóm máu <span className="font-medium text-foreground">{bloodLabel(donor.bloodGroup, donor.rh)}</span>
        {donor.rareBlood && <RareBloodBadge note={donor.rareBloodNote} showNote className="ml-2" />}
      </span>
      {extra}
      {donor.medicalHistory && (
        <p className="w-full text-xs text-muted-foreground">
          <span className="font-medium text-foreground">Tiền sử:</span> {donor.medicalHistory}
        </p>
      )}
    </div>
  );
}
