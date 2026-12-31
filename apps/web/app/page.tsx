import Image from "next/image";
import Link from "next/link";
import hero from "../public/landing/hero.jpg";

export default function Landing() {
  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden bg-night text-white">
      <Image
        src={hero}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[50%_55%]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[#161b21]/70" />

      <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-col items-center px-6 text-center">
      <div className="mb-8 flex flex-col items-center gap-3">
        <Image
          src="/logo.svg"
          alt=""
          width={72}
          height={72}
          className="rounded-2xl"
        />
        <p className="text-sm font-medium uppercase tracking-[0.25em]">
          ClickJournal
        </p>
      </div>
        <h1 className="animate-rise-in text-[clamp(2.5rem,7vw,5.5rem)] leading-none font-semibold tracking-[-0.02em]">
          Get out there.
        </h1>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/90">
          Photograph your city, one place at a time.
        </p>
        <nav
          aria-label="Account"
          className="mt-8 flex w-full max-w-sm flex-col gap-3 min-[360px]:flex-row"
        >
          <Link
            href="/login"
            className="flex min-h-11 flex-1 items-center justify-center rounded-full bg-signal px-6 py-3 font-medium text-on-signal transition-colors hover:bg-signal-strong"
          >
            Sign up
          </Link>
          <Link
            href="/login"
            className="flex min-h-11 flex-1 items-center justify-center rounded-full border border-white/80 px-6 py-3 font-medium text-white transition-colors hover:bg-white/10"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </main>
  );
}
