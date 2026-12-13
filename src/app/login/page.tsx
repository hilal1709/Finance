import { cookies } from "next/headers";
import { backendRequest, sessionCookie } from "@/lib/backend";
import { redirect } from "next/navigation";
import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { AccountingIllustration } from "@/components/accounting-illustration";
import { StatefulButton } from "@/components/ui/stateful-button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { AceternitySurface } from "@/components/ui/aceternity-surface";
import { StudioCarousel } from "@/components/notice-carousel";
import { StudioPage, StudioTrace } from "@/components/studio-page";
import { Icon, IconCredit } from "@/components/ui/icon";

export const instant = false;

async function authenticate(formData: FormData) {
  "use server";
  let response: Response;
  try {
    response = await backendRequest("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email: formData.get("email"), password: formData.get("password") }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    redirect("/login?error=unavailable");
  }
  if (response.status === 401) redirect("/login?error=credentials");
  if (response.status === 429) redirect("/login?error=throttled");
  if (!response.ok) redirect("/login?error=unavailable");

  const { token, maxAge } = await response.json() as { token: string; maxAge: number };
  (await cookies()).set(sessionCookie, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge,
  });
  redirect("/");
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="studio-auth">
      <StudioPage className="login-page studio-login">
        <AceternitySurface as="section" className="login-side" aria-labelledby="login-heading">
          <form className="login-form" action={authenticate}>
            <div className="login-brand">
              <div className="brand-mark"><BrandMark className="brand-symbol" /></div>
              <span className="brand-title">Digital Accounting</span>
            </div>
            <div className="studio-login-heading" data-studio-entry>
              <h1 id="login-heading">Masuk ke workspace</h1>
              <StudioTrace />
            </div>
            {error === "credentials" && <Alert role="alert" className="login-error">Email atau kata sandi tidak cocok, atau akun sedang nonaktif.</Alert>}
            {error === "unavailable" && <Alert role="alert" className="login-error">Layanan masuk sementara tidak tersedia. Coba lagi nanti.</Alert>}
            {error === "throttled" && <Alert role="alert" className="login-error">Terlalu banyak percobaan. Tunggu satu menit dan coba lagi.</Alert>}
            <Label className="field-label" htmlFor="email">Email kerja</Label>
            <Input className="field-control login-input" type="email" name="email" id="email" autoComplete="username" placeholder="nama@perusahaan.co.id" required />
            <Label className="field-label login-password-label" htmlFor="password">Kata sandi</Label>
            <Input className="field-control login-input" type="password" name="password" id="password" autoComplete="current-password" required />
            <StatefulButton className="action-button primary login-submit" type="submit" pendingLabel="Memeriksa akses…">
              Masuk <Icon name="arrow" size={16} />
            </StatefulButton>
            <Link href="/" className="preview-link" data-studio-feedback>Kembali ke pratinjau</Link>
            <IconCredit />
          </form>
        </AceternitySurface>
        <section className="login-visual" aria-labelledby="login-product-title">
          <div className="login-content">
            <h2 id="login-product-title">Dari pekerjaan harian ke bukti sumber.</h2>
            <AccountingIllustration scene="ledger" className="login-illustration" />
            <div data-aos="studio-reveal">
              <StudioCarousel title="Pratinjau workspace" slides={[
                { title: "Tugas & workload", description: "Pantau tenggat dan kapasitas tim." },
                { title: "Asset 360", description: "Cocokkan aset SAP dengan equipment dan lokasi." },
                { title: "Cost Analytics", description: "Telusuri perubahan biaya hingga transaksi sumber." },
              ]} />
            </div>
          </div>
        </section>
      </StudioPage>
    </main>
  );
}
