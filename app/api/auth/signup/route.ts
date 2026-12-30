import { runAuthHandler, str } from "@/lib/auth/api-helpers";
import { signupHospital, signupStaff } from "@/service/auth";

export async function POST(request: Request) {
  return runAuthHandler(
    request,
    async (body) => {
      const mode = body.mode === "staff" ? "staff" : "hospital";
      if (mode === "staff") {
        const report = await signupStaff({
          hospitalCode: str(body.hospitalCode),
          name: str(body.name),
          email: str(body.email),
          phone: str(body.phone),
          password: str(body.password),
          role: str(body.role, "RECEPTIONIST"),
          department: str(body.department) || undefined,
        });
        return { ok: true, mode, ...report };
      }
      const report = await signupHospital({
        hospitalName: str(body.hospitalName),
        city: str(body.city) || undefined,
        address: str(body.address) || undefined,
        country: str(body.country) || undefined,
        phone: str(body.phone) || undefined,
        plan: str(body.plan, "PROFESSIONAL"),
        adminName: str(body.adminName),
        adminEmail: str(body.adminEmail),
        adminPhone: str(body.adminPhone),
        password: str(body.password),
      });
      return { ok: true, mode, ...report };
    },
    { status: 201 },
  );
}
