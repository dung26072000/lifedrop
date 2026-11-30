import type { Donation, StaffUser } from "@prisma/client";

/** STAFF chỉ sửa lượt hiến chưa công bố; ADMIN sửa được mọi lượt. */
export function canEditDonation(staff: Pick<StaffUser, "role">, donation: Pick<Donation, "status">) {
  return staff.role === "ADMIN" || donation.status === "DRAFT";
}
