import { RareBloodBadge } from "@/components/rare-blood-badge";
import Link from "next/link";
import type { BloodGroup, Prisma } from "@prisma/client";
import { Plus, Printer, Search } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Select,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  buttonVariants,
} from "@/components/ui";
import { PAGE_SIZE, Pagination, pageFrom } from "@/components/pagination";
import { db } from "@/lib/db";
import { ageFromDob } from "@/lib/dates";
import { BLOOD_GROUPS, GENDER_LABEL, bloodLabel } from "@/lib/labels";
import { requireStaff } from "@/lib/session";

export const metadata = { title: "Người hiến" };

export default async function DonorsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; blood?: string; rare?: string; page?: string }>;
}) {
  await requireStaff();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const blood = BLOOD_GROUPS.includes(sp.blood as BloodGroup) ? (sp.blood as BloodGroup) : undefined;
  const rare = sp.rare === "1";
  const page = pageFrom(sp.page);

  const where: Prisma.DonorWhereInput = {
    ...(blood ? { bloodGroup: blood } : {}),
    ...(rare ? { rareBlood: true } : {}),
    ...(q
      ? {
          OR: [
            { cccd: { contains: q } },
            { phone: { contains: q } },
            { fullName: { contains: q, mode: "insensitive" } },
            { rareBloodNote: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, donors] = await Promise.all([
    db.donor.count({ where }),
    db.donor.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { donations: true } } },
    }),
  ]);

  const href = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (blood) params.set("blood", blood);
    if (rare) params.set("rare", "1");
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return `/admin/donors${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Người hiến"
        description={`${total} hồ sơ`}
        actions={
          <>
            <a
              href="/admin/print/questionnaire"
              target="_blank"
              rel="noopener"
              className={buttonVariants({ variant: "outline" })}
            >
              <Printer /> In phiếu trắng
            </a>
            <Link href="/admin/donors/new" className={buttonVariants()}>
              <Plus /> Thêm người hiến
            </Link>
          </>
        }
      />
      <Card>
        <form className="flex flex-wrap gap-2 border-b p-4">
          <div className="relative min-w-60 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input name="q" defaultValue={q} placeholder="Tìm theo CCCD, họ tên, số điện thoại" className="pl-9" />
          </div>
          <Select name="blood" defaultValue={blood ?? ""} className="w-40" aria-label="Lọc nhóm máu">
            <option value="">Mọi nhóm máu</option>
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>
                Nhóm {g}
              </option>
            ))}
          </Select>
          <label className="flex items-center gap-2 rounded-md border px-3 text-sm">
            <input type="checkbox" name="rare" value="1" defaultChecked={rare} className="size-4 accent-[var(--primary)]" />
            Chỉ nhóm máu hiếm
          </label>
          <Button variant="secondary">Lọc</Button>
        </form>
        {donors.length === 0 ? (
          <EmptyState>
            Không tìm thấy người hiến.{" "}
            {/^\d{12}$/.test(q) && (
              <Link href={`/admin/donors/new?cccd=${q}`} className="font-medium text-primary hover:underline">
                Tạo hồ sơ với CCCD {q}
              </Link>
            )}
          </EmptyState>
        ) : (
          <Table>
            <THead>
              <tr>
                <TH>Họ tên</TH>
                <TH>CCCD</TH>
                <TH>Tuổi / Giới</TH>
                <TH>Nhóm máu</TH>
                <TH>Điện thoại</TH>
                <TH className="text-right">Số lần hiến</TH>
                <TH>Tài khoản</TH>
              </tr>
            </THead>
            <TBody>
              {donors.map((d) => (
                <TR key={d.id}>
                  <TD>
                    <Link href={`/admin/donors/${d.id}`} className="font-medium hover:text-primary hover:underline">
                      {d.fullName}
                    </Link>
                  </TD>
                  <TD className="tabular-nums">{d.cccd}</TD>
                  <TD>
                    {ageFromDob(d.dob)} · {GENDER_LABEL[d.gender]}
                  </TD>
                  <TD>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{bloodLabel(d.bloodGroup, d.rh)}</Badge>
                      {d.rareBlood && <RareBloodBadge note={d.rareBloodNote} />}
                    </div>
                  </TD>
                  <TD className="tabular-nums">{d.phone}</TD>
                  <TD className="text-right tabular-nums">{d._count.donations}</TD>
                  <TD>
                    {d.passwordHash ? (
                      <Badge variant="success">Đã kích hoạt</Badge>
                    ) : (
                      <Badge variant="secondary">Chưa đăng ký</Badge>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
        <Pagination page={page} total={total} makeHref={href} />
      </Card>
    </>
  );
}
