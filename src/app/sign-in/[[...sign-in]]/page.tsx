import { SignIn } from "@clerk/nextjs";
import Image from "next/image";
import { useTranslations } from "next-intl";

export default function SignInPage() {
  const t = useTranslations("LoginPage");

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Image src="/favicon.svg" alt="Logo" width={48} height={48} className="mx-auto h-12 w-12" />
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            {t("brandTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">{t("brandDesc")}</p>
        </div>
        <div className="rounded-xl border bg-card p-6 shadow-sm">
          <SignIn fallbackRedirectUrl="/dash" />
        </div>
      </div>
    </div>
  );
}
