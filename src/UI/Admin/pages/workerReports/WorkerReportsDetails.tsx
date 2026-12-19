
import { useCallback, useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
    ArrowRight,
    CalendarDays,
    FileText,
    UserRound,
    Wallet,
    Plus,
    Pencil,
    CheckCircle2
} from "lucide-react"
import Loader from "../../shared/loading"
import NoData from "../../shared/nodata"
import Pagination from "../../shared/Pagination"
import {
    customConfirm,
    showError,
    showSuccess
} from "../../../../services/sweetAlert"

export function WorkerReportsDetails() {
    const { workerId: workerIdParam } = useParams()
    const workerId = Number(workerIdParam)
    const navigate = useNavigate()

    const [worker, setWorker] = useState<AppWorker | null>(null)
    const [days, setDays] = useState<WorkerReportDay[]>([])
    const [currentPage, setCurrentPage] = useState(1)
    const [total, setTotal] = useState(0)
    const [totalPages, setTotalPages] = useState(0)
    const [loading, setLoading] = useState(true)
    const [settlingDate, setSettlingDate] = useState<string | null>(null)
    const [error, setError] = useState("")

    const itemsPerPage = 10

    const formatMoney = (value: number) =>
        Number(value || 0).toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })

    const formatDate = (value: string) => {
        if (!value) return "-"
        const date = new Date(`${value}T00:00:00`)
        if (Number.isNaN(date.getTime())) return value

        return date.toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "long",
            day: "numeric"
        })
    }

    const formatDateTime = (value: string) => {
        if (!value) return "-"
        const date = new Date(value.replace(" ", "T"))
        if (Number.isNaN(date.getTime())) return value

        return date.toLocaleString("ar-EG", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit"
        })
    }

    const fetchData = useCallback(async () => {
        if (!Number.isInteger(workerId) || workerId <= 0) {
            setError("رقم العامل غير صحيح")
            setLoading(false)
            return
        }

        setLoading(true)
        setError("")

        try {
            const [workerResult, daysResult] = await Promise.all([
                window.electron.workers.getWorker(workerId),
                window.electron.workerReports.getAllDays(
                    workerId,
                    currentPage,
                    itemsPerPage
                )
            ])

            if (!workerResult.success || !workerResult.data) {
                throw new Error(
                    workerResult.message || "تعذر تحميل بيانات العامل"
                )
            }

            if (!daysResult.success) {
                throw new Error(
                    daysResult.message || "تعذر تحميل البلاغات"
                )
            }

            setWorker(workerResult.data)
            setDays(daysResult.data || [])
            setTotal(daysResult.total || 0)
            setTotalPages(daysResult.totalPages || 0)
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "حدث خطأ أثناء تحميل البلاغات"
            )
        } finally {
            setLoading(false)
        }
    }, [workerId, currentPage])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    const handleSettleDay = async (reportDate: string) => {
        const confirmed = await customConfirm(
            "تصفية اليوم",
            "هل أنت متأكد أنك تريد تصفية هذا اليوم؟ لن تتمكن من تعديل البلاغات بعد التصفية.",
            "نعم، صفّي اليوم",
            "إلغاء"
        )

        if (!confirmed) return

        setSettlingDate(reportDate)

        try {
            const result = await window.electron.workerReports.settleDay(
                workerId,
                reportDate
            )

            if (!result.success) {
                showError(result.message || "تعذر تصفية اليوم")
                return
            }

            showSuccess("تمت تصفية اليوم بنجاح")
            await fetchData()
        } catch (err) {
            showError(
                err instanceof Error
                    ? err.message
                    : "حدث خطأ أثناء تصفية اليوم"
            )
        } finally {
            setSettlingDate(null)
        }
    }

    const handleEditDay = (reportDate: string) => {
        navigate(
            `/worker-reports/${workerId}/edit/${encodeURIComponent(reportDate)}`
        )
    }

    if (loading) {
        return (
            <div dir="rtl" className="min-h-full bg-[#FAF7F2] p-5">
                <Loader force contained />
            </div>
        )
    }

    return (
        <div
            dir="rtl"
            className="min-h-full space-y-6 bg-[#FAF7F2] p-5"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <button
                        type="button"
                        onClick={() => navigate("/worker-reports")}
                        className="mb-4 flex items-center gap-2 text-sm font-bold text-[#0F766E] transition-colors hover:text-[#115E59]"
                    >
                        <ArrowRight size={18} />
                        العودة إلى العمال
                    </button>

                    <h1 className="text-2xl font-extrabold text-[#1C1917]">
                        بلاغات العامل
                    </h1>

                    <p className="mt-2 text-sm font-semibold text-[#57534E]">
                        إدارة ومتابعة جميع أوردرات العامل
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => navigate(`/worker-reports/${workerId}/add`)}
                    className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#115E59] active:scale-[0.98]"
                >
                    <Plus size={19} strokeWidth={2.5} />
                    إضافة أوردر جديد
                </button>
            </div>

            {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center font-bold text-red-700">
                    {error}
                </div>
            ) : worker ? (
                <>
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#DAD2C7] bg-white p-5 shadow-sm">
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#E8F7F2] text-[#0F766E]">
                            <UserRound size={28} />
                        </div>

                        <div>
                            <h2 className="text-xl font-extrabold text-[#1C1917]">
                                {worker.name}
                            </h2>

                            <p
                                className="mt-1 text-sm font-bold text-[#78716C]"
                                dir="ltr"
                            >
                                {worker.phone || "لا يوجد رقم هاتف"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-[#DAD2C7] bg-white p-4">
                        <div className="flex items-center gap-2 text-base font-extrabold text-[#57534E]">
                            <FileText size={20} className="text-[#0F766E]" />
                            إجمالي أيام العمل
                        </div>

                        <span className="text-lg font-extrabold text-[#0F766E]">
                            {total.toLocaleString("en-US")}
                        </span>
                    </div>

                    {days.length === 0 ? (
                        <div className="rounded-xl border border-[#DAD2C7] bg-white px-6 py-10">
                            <NoData
                                icon={<FileText size={48} />}
                                message="لا توجد بلاغات مسجلة لهذا العامل"
                            />
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {days.map(day => {
                                const reports = [...(day.reports || [])].sort(
                                    (a, b) => {
                                        const dateDifference =
                                            new Date(b.createdAt).getTime() -
                                            new Date(a.createdAt).getTime()

                                        return dateDifference || b.id - a.id
                                    }
                                )

                                return (
                                    <section
                                        key={day.id || day.reportDate}
                                        className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE5DC] bg-[#F6F3EC] p-5">
                                            <div className="flex items-center gap-3">
                                                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#CDEEE5] text-[#0F766E]">
                                                    <CalendarDays size={22} />
                                                </div>

                                                <div>
                                                    <h3 className="text-lg font-extrabold text-[#1C1917]">
                                                        {formatDate(day.reportDate)}
                                                    </h3>

                                                    <p className="text-sm font-bold text-[#78716C]">
                                                        {reports.length.toLocaleString("en-US")} بلاغ
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {day.isSettled ? (
                                                    <span className="flex items-center gap-2 rounded-lg bg-[#E8F7F2] px-4 py-2 text-sm font-extrabold text-[#0F766E]">
                                                        <CheckCircle2 size={17} />
                                                        تمت التصفية
                                                    </span>
                                                ) : (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleEditDay(day.reportDate)
                                                            }
                                                            className="flex items-center gap-2 rounded-lg border border-[#0F766E] bg-white px-4 py-2 text-sm font-extrabold text-[#0F766E] transition-colors hover:bg-[#E8F7F2]"
                                                        >
                                                            <Pencil size={17} />
                                                            تعديل البلاغات
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleSettleDay(day.reportDate)
                                                            }
                                                            disabled={
                                                                settlingDate === day.reportDate
                                                            }
                                                            className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-sm font-extrabold text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
                                                        >
                                                            <CheckCircle2 size={17} />
                                                            {settlingDate === day.reportDate
                                                                ? "جاري التصفية..."
                                                                : "تصفية اليوم"}
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                                            <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                                <p className="text-sm font-bold text-[#78716C]">
                                                    إجمالي أجور البلاغات
                                                </p>

                                                <p className="mt-2 text-lg font-extrabold text-[#0F766E]">
                                                    {formatMoney(day.totalWorkerPrices)}
                                                </p>
                                            </div>

                                            <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                                <p className="text-sm font-bold text-[#78716C]">
                                                    إجمالي خارج الضمان
                                                </p>

                                                <p className="mt-2 text-lg font-extrabold text-[#B45309]">
                                                    {formatMoney(day.totalOutsideWarranty)}
                                                </p>
                                            </div>

                                            <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                                <p className="flex items-center gap-2 text-sm font-bold text-[#78716C]">
                                                    <Wallet size={17} />
                                                    صافي اليوم
                                                </p>

                                                <p
                                                    className={`mt-2 text-lg font-extrabold ${
                                                        day.netTotal < 0
                                                            ? "text-red-600"
                                                            : "text-[#0F766E]"
                                                    }`}
                                                >
                                                    {formatMoney(Math.abs(day.netTotal))}
                                                    {day.netTotal < 0 ? " عليه" : ""}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="overflow-x-auto">
                                            <table className="w-full min-w-[1050px] border-collapse text-center text-sm">
                                                <thead>
                                                    <tr className="bg-[#F6F3EC] text-[#57534E]">
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            رقم البلاغ
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            الشركة
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            الجهاز
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            حالة الصيانة
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            أجر العامل
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            خارج الضمان
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            الصافي
                                                        </th>
                                                        <th className="border-y border-[#EAE5DC] px-4 py-4 font-extrabold">
                                                            وقت التسجيل
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {reports.map(report => {
                                                        const net =
                                                            report.workerPrice -
                                                            report.outsideWarrantyAmount

                                                        return (
                                                            <tr
                                                                key={report.id}
                                                                className="transition-colors hover:bg-[#FAF7F2]"
                                                            >
                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-bold text-[#1C1917]">
                                                                    {report.reportNo}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-semibold text-[#57534E]">
                                                                    {report.companyName}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-semibold text-[#57534E]">
                                                                    {report.deviceName}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-semibold text-[#57534E]">
                                                                    {report.maintenanceStatusName}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-bold text-[#0F766E]">
                                                                    {formatMoney(report.workerPrice)}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-bold text-[#B45309]">
                                                                    {formatMoney(report.outsideWarrantyAmount)}
                                                                </td>

                                                                <td
                                                                    className={`border-b border-[#EAE5DC] px-4 py-4 font-extrabold ${
                                                                        net < 0
                                                                            ? "text-red-600"
                                                                            : "text-[#0F766E]"
                                                                    }`}
                                                                >
                                                                    {formatMoney(Math.abs(net))}
                                                                    {net < 0 ? " عليه" : ""}
                                                                </td>

                                                                <td className="border-b border-[#EAE5DC] px-4 py-4 font-semibold text-[#78716C]">
                                                                    {formatDateTime(report.createdAt)}
                                                                </td>
                                                            </tr>
                                                        )
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {day.isSettled && day.settledAt && (
                                            <div className="border-t border-[#EAE5DC] px-5 py-3 text-sm font-semibold text-[#78716C]">
                                                تاريخ التصفية: {formatDateTime(day.settledAt)}
                                            </div>
                                        )}
                                    </section>
                                )
                            })}
                        </div>
                    )}

                    {totalPages > 1 && (
                        <div className="rounded-xl border border-[#DAD2C7] bg-white px-4 py-3 shadow-sm">
                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                total={total}
                                onPageChange={setCurrentPage}
                                isRtl
                            />
                        </div>
                    )}
                </>
            ) : null}
        </div>
    )
}
