import { Badge, Card, CardContent, CardHeader, CardTitle, PageHeader, Select, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { SubmitButton } from "@/components/submit-button";
import { db } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/labels";
import { requireAdmin } from "@/lib/session";
import { setStaffRole, toggleStaffActive } from "./actions";
import { CreateStaffForm, ResetPasswordInline } from "./forms";

export const metadata = { title: "Tài khoản" };

export default async function StaffPage() {
  const me = await requireAdmin();
  const users = await db.staffUser.findMany({ orderBy: [{ active: "desc" }, { createdAt: "asc" }] });
  return (
    <>
      <PageHeader title="Tài khoản quản trị và nhân viên" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Table>
            <THead>
              <tr>
                <TH>Họ tên</TH>
                <TH>Vai trò</TH>
                <TH>Trạng thái</TH>
                <TH />
              </tr>
            </THead>
            <TBody>
              {users.map((u) => {
                const self = u.id === me.id;
                return (
                  <TR key={u.id} className={u.active ? undefined : "opacity-60"}>
                    <TD>
                      <p className="font-medium">
                        {u.name} {self && <span className="text-xs text-muted-foreground">(bạn)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </TD>
                    <TD>
                      {self ? (
                        ROLE_LABEL[u.role]
                      ) : (
                        <form action={setStaffRole.bind(null, u.id)} className="flex gap-2">
                          <Select name="role" defaultValue={u.role} className="h-8 w-32 text-xs" aria-label="Vai trò">
                            <option value="STAFF">Nhân viên</option>
                            <option value="ADMIN">Quản trị</option>
                          </Select>
                          <SubmitButton size="sm" variant="ghost" pendingText="…">
                            Đổi
                          </SubmitButton>
                        </form>
                      )}
                    </TD>
                    <TD>
                      <Badge variant={u.active ? "success" : "secondary"}>{u.active ? "Hoạt động" : "Đã khoá"}</Badge>
                    </TD>
                    <TD>
                      <div className="flex flex-wrap items-center justify-end gap-1">
                        <ResetPasswordInline id={u.id} />
                        {!self && (
                          <form action={toggleStaffActive.bind(null, u.id)}>
                            <SubmitButton size="sm" variant="ghost" pendingText="…">
                              {u.active ? "Khoá" : "Mở khoá"}
                            </SubmitButton>
                          </form>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </Card>
        <Card className="content-start">
          <CardHeader>
            <CardTitle>Tạo tài khoản</CardTitle>
          </CardHeader>
          <CardContent>
            <CreateStaffForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
