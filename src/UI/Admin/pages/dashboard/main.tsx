
import { useCallback, useEffect, useState } from "react"
import { CheckCircle, ShoppingCart, Shapes, RefreshCw } from "lucide-react"

export default function Dashboard() {
    const [stats, setStats] = useState<DashboardStats>({
        completedInvoices: 0,
        remainingInvoices: 0,
        totalCategories: 0
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const fetchStats = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const result = await window.electron.stats.getDashboard()

            if (result.success) {
                setStats(result.data)
            } else {
                setError(result.message || "فشل جلب الإحصائيات")
            }
        } catch (error) {
            console.error("Dashboard Stats Error:", error)
            setError(
                error instanceof Error
                    ? error.message
                    : String(error)
            )
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchStats()
    }, [fetchStats])

    const cards = [
        {
            title: "الفواتير المنتهية",
            value: stats.completedInvoices,
            Icon: CheckCircle,
            color: "text-[#0F766E]",
            background: "bg-[#CDEEE5]"
        },
        {
            title: "الفواتير غير المنتهية",
            value: stats.remainingInvoices,
            Icon: ShoppingCart,
            color: "text-[#D97706]",
            background: "bg-[#FEF0D9]"
        },
        {
            title: "عدد الأصناف",
            value: stats.totalCategories,
            Icon: Shapes,
            color: "text-[#57534E]",
            background: "bg-[#F6F3EC]"
        }
    ]

    return (
        <div
            dir="rtl"
            className="min-h-full space-y-7 bg-[#FAF7F2] p-5"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-[#1C1917]">
                        لوحة التحكم
                    </h1>
                    <p className="mt-2 text-sm font-semibold text-[#57534E]">
                        نظرة عامة على الفواتير والأصناف
                    </p>
                </div>

                <button
                    onClick={fetchStats}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-[#DAD2C7] bg-white px-5 py-2.5 text-sm font-bold text-[#57534E] shadow-sm transition-all hover:border-[#0F766E] hover:bg-[#CDEEE5] hover:text-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
                    تحديث
                </button>
            </div>

            {error && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                    <span className="font-bold">{error}</span>
                    <button
                        onClick={fetchStats}
                        className="font-extrabold underline underline-offset-4 hover:text-red-900"
                    >
                        إعادة المحاولة
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {cards.map(({ title, value, Icon, color, background }) => (
                    <div
                        key={title}
                        className="rounded-xl border border-[#DAD2C7] bg-white p-6 shadow-[0_8px_24px_rgba(0,0,0,0.05)] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(0,0,0,0.08)]"
                    >
                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <p className="text-base font-bold text-[#57534E]">
                                    {title}
                                </p>

                                <h2 className="mt-4 text-3xl font-extrabold tabular-nums text-[#1C1917]">
                                    {loading ? (
                                        <span className="text-[#DAD2C7]">...</span>
                                    ) : (
                                        value.toLocaleString("en-US")
                                    )}
                                </h2>
                            </div>

                            <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl ${background} ${color}`}>
                                <Icon size={32} strokeWidth={2.5} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    )
}
