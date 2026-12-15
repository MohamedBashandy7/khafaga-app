export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <main
            dir="rtl"
            className="flex h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#FAF7F2] to-[#F7F2EA] px-4 py-3"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="w-full max-w-[560px]">
                <div className="overflow-hidden rounded-lg border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="h-1 w-full bg-[#0F766E]" />
                    <div className="px-7 py-5 sm:px-9 sm:py-6">
                        {children}
                    </div>
                </div>
            </div>
        </main>
    )
}
