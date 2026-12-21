# Kiểm tra API bổ sung cho UC-01 đến UC-04

Ngày 21/12/2026, trên mã nguồn `a27d020`, bộ gốc `tests/auth.test.ts` đạt 100/100. Một số bài gốc kiểm tra cùng chức năng nhưng khác giá trị biên. Đợt bổ sung dưới đây đạt 17/17 bài trên SQLite riêng. Các bài có thể kiểm tra nhiều mã TC, nên không cộng số bài Vitest với số dòng trong bảng.

| Phạm vi | Đối chiếu bổ sung |
|---|---|
| UC-01 | Email 254 và 255 ký tự, mật khẩu 7, 8, 72 và 73 byte. Hai đăng ký đồng thời cùng email chuẩn hóa trả 201 và 409, chỉ tạo một bản ghi. |
| UC-02 | Đăng xuất khi thiếu cookie, kiểm tra thông báo đăng nhập, tài khoản khóa, đăng xuất khác nguồn, GET me với phiên hết hạn và sau khi tài khoản bị khóa. |
| UC-03 | Cập nhật riêng tên, kiểm tra kích thước và chữ ký tệp, xác minh khóa tài khoản trong lúc ghi ảnh. |
| UC-04 | Mật khẩu cũ 6 ký tự, mật khẩu mới 7 hoặc 8 ký tự, 72 hoặc 73 byte. Hai lần đổi đồng thời trả 200 và 409, hash khớp mật khẩu thắng. |

Với TC-03.1.5.2-1, bộ kiểm tra chèn thao tác khóa bằng Prisma ngay trước lệnh cập nhật ảnh, rồi chạy lệnh cập nhật thật. SQLite từ chối ghi, API trả 403, đường dẫn cũ và danh sách tệp giữ nguyên. Không giả lập mã lỗi P2025. Ca kích thước 5 MiB chỉ kiểm tra chữ ký và số byte, việc hiển thị ảnh được thử riêng trên trình duyệt.

## Tái hiện trong bản sao tạm

Lưu đoạn dưới thành `tests/tv1-local.test.ts` trong bản sao sạch. Dùng SQLite kiểm thử mới, chạy `npm run test -- tests/tv1-local.test.ts --reporter=verbose` rồi bỏ tệp tạm trước khi chạy bộ chuẩn. Vitest dùng global setup của dự án. Khi môi trường không hỗ trợ socket IPC của tsx CLI, chạy cùng tệp seed qua `node --import tsx prisma/seed.ts`. Không thay đổi bài kiểm thử gốc.

```ts
import { randomUUID } from "node:crypto";
import { readdir, unlink } from "node:fs/promises";
import { it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { hash, compare } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { AUTH_COOKIE_NAME, createSessionToken, SESSION_MAX_AGE } from "@/lib/auth";
import { authRateLimiter } from "@/features/auth/rate-limit";
import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as logout } from "@/app/api/auth/logout/route";
import { GET as me, PATCH as update } from "@/app/api/auth/me/route";
import { POST as upload } from "@/app/api/auth/me/media/route";
import { PATCH as change } from "@/app/api/auth/password/route";

const origin = "http://localhost:3000";
const dir = "public/uploads/profiles";
const fullName = "Kiểm thử TV1";
const emails = new Set<string>();
beforeEach(() => { authRateLimiter.clear(); });
afterEach(async () => {
  vi.restoreAllMocks();
  await prisma.user.deleteMany({ where: { email: { in: [...emails] } } });
  emails.clear();
});
function request(path: string, method: string, body?: unknown, cookie = "") {
  const multi = body instanceof FormData;
  return new NextRequest(origin + "/api/auth/" + path, {
    method, headers: { Origin: origin, Cookie: cookie, ...(multi ? {} : { "Content-Type": "application/json" }) },
    body: multi ? body : JSON.stringify(body),
  });
}
function signup(email: string, password: string) {
  emails.add(email.trim().toLowerCase());
  return register(request("register", "POST", { email, password, fullName }));
}
async function fixture(password = "TestTV1-888") {
  const email = randomUUID()+"@example.test";
  emails.add(email);
  const passwordHash = await hash(password,10);
  const account = await prisma.user.create({ data:{email, fullName, passwordHash} });
  const where = {id:account.id};
  const cookie = AUTH_COOKIE_NAME+"="+createSessionToken(account.id);
  const read = () => prisma.user.findUniqueOrThrow({where});
  return { email, password, passwordHash, cookie, where, read };
}
for (const [id,len,bytes,status] of [
  ["3.1",255,8,400],["3.2",254,7,400],["3.3",50,73,400],["2.3",254,8,201],["2.4",50,72,201],
] as const) {
  it("TC-01.1."+id+"-1",async()=>{
    const email = "a".repeat(len-13)+"@example.test";
    expect(email.length).toBe(len);
    const res=await signup(email,"X".repeat(bytes));
    expect(res.status).toBe(status);
    if(status===400)expect((await res.json()).error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.user.count({where:{email}})).toBe(status===201?1:0);
  });
}
it("TC-01.1.5.1-1", async()=>{
  const email=randomUUID()+"@example.test";
  const rs=await Promise.all([email," "+email.toUpperCase()+" "].map(e=>signup(e,"Tv1-123456")));
  expect(rs.map(r=>r.status).sort()).toEqual([201,409]);
  expect((await rs.find(r=>r.status===409)!.json()).error.code).toBe("CONFLICT");
  expect(await prisma.user.count({where:{email}})).toBe(1);
});
it("TC-02.1.2.1-1", async()=>{
  const res=await logout(request("logout","POST",{}));
  expect(res.status).toBe(200);
  expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
});
it("TC-02.1.3.1-1 / TC-02.1.3.2-1 / TC-02.1.3.3-1 / TC-02.1.3.4-1",async()=>{
  const f=await fixture();
  for(const email of [f.email,randomUUID()+"@example.test"]){
    const res=await login(request("login","POST",{email,password:"Wrong-password"}));
    expect(res.status).toBe(401);
    expect((await res.json()).error.message).toBe("Email hoặc mật khẩu không đúng.");
    expect(res.headers.get("set-cookie")).toBeNull();
  }
  const cross=request("logout","POST",{},f.cookie);
  cross.headers.set("Sec-Fetch-Site","cross-site");
  const res=await logout(cross);
  expect(res.status).toBe(403);
  expect(res.headers.get("set-cookie")).toBeNull();
  await prisma.user.update({where:f.where,data:{status:"LOCKED"}});
  const denied=await login(request("login","POST",{email:f.email,password:f.password}));
  expect(denied.status).toBe(403);
  expect((await denied.json()).error.code).toBe("FORBIDDEN");
  expect(denied.headers.get("set-cookie")).toBeNull();
});
it("TC-02.1.4.2-1 / TC-02.1.5.1-1 / TC-03.1.3.1-1",async()=>{
  const f=await fixture();
  const now=Date.now();
  vi.spyOn(Date,"now").mockReturnValue(now-(SESSION_MAX_AGE+10)*1000);
  const expired=AUTH_COOKIE_NAME+"="+createSessionToken(f.where.id);
  vi.restoreAllMocks();
  for(const token of ["",expired]){
    const res=await me(request("me","GET",undefined,token));
    expect(res.status).toBe(401);
    expect((await res.json()).error.code).toBe("UNAUTHENTICATED");
  }
  await prisma.user.update({where:f.where,data:{status:"LOCKED"}});
  const res=await me(request("me","GET",undefined,f.cookie));
  expect(res.status).toBe(403);
  expect((await res.json()).error.code).toBe("FORBIDDEN");
});
it("TC-03.1.1.1-1",async()=>{
  const f=await fixture(),before=await f.read();
  const res=await update(request("me","PATCH",{fullName:"  Tên Mới  "},f.cookie));
  expect(res.status).toBe(200);
  const after=await f.read();
  expect(after).toEqual({...before,fullName:"Tên Mới",updatedAt:after.updatedAt});
});
function media(cookie:string,bytes:Uint8Array<ArrayBuffer>){
  const form=new FormData();
  form.set("kind","avatar");form.set("file",new File([bytes],"image.png",{type:"image/png"}));
  return request("me/media","POST",form,cookie);
}
const png=Uint8Array.of(137,80,78,71,13,10,26,10,0,0,0,0);
it("TC-03.1.2.3-1 / TC-03.1.3.3-1 đến TC-03.1.3.6-1",async()=>{
  const f=await fixture(),max=5242880;
  const big=new Uint8Array(max+1);big.set(png);
  for(const bytes of [new Uint8Array(),big,Uint8Array.of(255,216,255,224,0,0,0,0,0,0,0,0),new Uint8Array(20)]){
    expect((await upload(media(f.cookie,bytes))).status).toBe(400);
    expect((await f.read()).avatarUrl).toBeNull();
  }
  expect((await upload(media(f.cookie,big.slice(0,max)))).status).toBe(201);
  await unlink("public"+(await f.read()).avatarUrl);
});
it("TC-03.1.5.2-1",async()=>{
  const f=await fixture();
  const old="/uploads/profiles/tv1-before.png";
  await prisma.user.update({where:f.where,data:{avatarUrl:old}});
  const req=media(f.cookie,png);
  const before=(await readdir(dir)).sort();
  const original=prisma.user.update.bind(prisma.user);
  const lock=vi.spyOn(prisma.user,"update").mockImplementationOnce(async args=>{
    await original({where:f.where,data:{status:"LOCKED"}});
    return original(args);
  });
  const response=await upload(req);
  expect(lock).toHaveBeenCalledOnce();
  expect(response.status).toBe(403);
  expect((await response.json()).error.code).toBe("FORBIDDEN");
  expect((await f.read()).avatarUrl).toBe(old);
  expect((await readdir(dir)).sort()).toEqual(before);
});
for(const [id,old,next,status] of [
  ["2.1","123456","abcdefgh",200],["2.2","TestTV1-888","á".repeat(36),200],
  ["3.1","TestTV1-888","1234567",400],["3.2","TestTV1-888","á".repeat(36)+"a",400],
] as const){
  it("TC-04.1."+id+"-1",async()=>{
    const f=await fixture(old);
    const res=await change(request("password","PATCH",{currentPassword:old,newPassword:next,confirmPassword:next},f.cookie));
    expect(res.status).toBe(status);
    const stored=(await f.read()).passwordHash;
    if(status===400)expect(stored).toBe(f.passwordHash);
    else expect(await compare(next,stored)).toBe(true);
  });
}
it("TC-04.1.5.1-1",async()=>{
  const f=await fixture();
  const options=["NewTv1-AAA","NewTv1-BBB"];
  const rs=await Promise.all(options.map(next=>change(request("password","PATCH",{currentPassword:f.password,newPassword:next,confirmPassword:next},f.cookie))));
  expect(rs.map(r=>r.status).sort()).toEqual([200,409]);
  expect((await rs.find(r=>r.status===409)!.json()).error.code).toBe("CONFLICT");
  expect(await compare(options[rs.findIndex(r=>r.status===200)],(await f.read()).passwordHash)).toBe(true);
});
```
