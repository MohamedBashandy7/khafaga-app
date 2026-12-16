
import { useInvoicesPurchase } from "../../../Hooks/useInvoicesPurchase"
import Loader from "../../../shared/loading"
import NoData from "../../../shared/nodata"
import Pagination from "../../../shared/Pagination"
import { useEffect, useRef, useState } from "react"
import { useNavigate, Link } from "react-router-dom"
import {
    confirmDelete,
    showError,
    showSuccess
} from "../../../../../services/sweetAlert"
import {
    Plus,
    Search,
    RotateCcw,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Pencil,
    Trash2,
    ArrowDown,
    ArrowUp,
    Filter
} from "lucide-react"

const formatDateValue = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")

    return `${year}-${month}-${day}`
}

const getDateFromValue = (value: string) => {
    const [year, month, day] = value.split("-").map(Number)
    return new Date(year, month - 1, day)
}

export function GetAllInvoicesPurchase() {
    const {
        invoices,
        total,
        currentPage: fetchedPage,
        totalPages,
        loading,
        error,
        fetchInvoices
    } = useInvoicesPurchase()

    const navigate = useNavigate()

    const searchRef = useRef<HTMLInputElement>(null)
    const addButtonRef = useRef<HTMLButtonElement>(null)

    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [invoiceNo, setInvoiceNo] = useState("")
    const [invoiceDate, setInvoiceDate] = useState("")
    const [status, setStatus] = useState<"" | "depleted" | "remaining">("")
    const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest")
    const [currentPage, setCurrentPage] = useState(1)
    const [calendarOpen, setCalendarOpen] = useState(false)
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const today = new Date()
        return new Date(today.getFullYear(), today.getMonth(), 1)
    })

    const itemsPerPage = 10

    const year = calendarMonth.getFullYear()
    const month = calendarMonth.getMonth()
    const firstDay = new Date(year, month, 1).getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const calendarDays = Array.from(
        { length: daysInMonth },
        (_, index) => index + 1
    )

    const weekdays = [
        "الأحد",
        "الإثنين",
        "الثلاثاء",
        "الأربعاء",
        "الخميس",
        "الجمعة",
        "السبت"
    ]

    useEffect(() => {
        const focusSearch = () => {
            const input = searchRef.current

            if (!input) return

            input.focus()
            input.setSelectionRange(input.value.length, input.value.length)
        }

        focusSearch()

        const observer = new MutationObserver(() => {
            const input = searchRef.current

            if (!input) return

            const alertOpen = document.querySelector(".swal2-container")

            if (!alertOpen && document.activeElement !== input) {
                focusSearch()
            }
        })

        observer.observe(document.body, {
            childList: true,
            subtree: true
        })

        return () => {
            observer.disconnect()
        }
    }, [])

    useEffect(() => {
        fetchInvoices(
            currentPage,
            itemsPerPage,
            invoiceNo.trim(),
            invoiceDate,
            status,
            sortOrder
        )
    }, [
        fetchInvoices,
        currentPage,
        invoiceNo,
        invoiceDate,
        status,
        sortOrder
    ])

    useEffect(() => {
        if (fetchedPage !== currentPage && !loading) {
            setCurrentPage(fetchedPage)
        }
    }, [fetchedPage, currentPage, loading])

    const handleSearch = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setCurrentPage(1)
    }

    const handleResetSearch = () => {
        setInvoiceNo("")
        setInvoiceDate("")
        setStatus("")
        setSortOrder("newest")
        setCurrentPage(1)
        setCalendarOpen(false)

        requestAnimationFrame(() => {
            searchRef.current?.focus()
        })
    }

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    const handleSelectDate = (day: number) => {
        const selectedDate = new Date(year, month, day)
        setInvoiceDate(formatDateValue(selectedDate))
        setCurrentPage(1)
        setCalendarOpen(false)
    }

    const handleDelete = async (id: string) => {
        const confirmed = await confirmDelete()
        if (!confirmed) return

        setDeletingId(id)

        try {
            const result = await window.electron.invoicesPurchase.delete(id)

            if (result.success) {
                await showSuccess("تم حذف الفاتورة بنجاح")

                await fetchInvoices(
                    currentPage,
                    itemsPerPage,
                    invoiceNo.trim(),
                    invoiceDate,
                    status,
                    sortOrder
                )
            } else {
                showError(result.message || "فشل الحذف")
            }
        } catch {
            showError("حدث خطأ أثناء حذف الفاتورة")
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <div
            className="min-h-full space-y-6 bg-[#FAF7F2] p-5"
            dir="rtl"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-[#1C1917]">
                        فواتير الشراء
                    </h1>
                    <p className="mt-2 text-sm font-semibold text-[#57534E]">
                        إدارة ومتابعة جميع فواتير الشراء
                    </p>
                </div>

                <button
                    ref={addButtonRef}
                    onClick={() => navigate("/invoices/purchase/add")}
                    className="flex cursor-pointer items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#115E59] active:scale-[0.98]"
                >
                    <Plus size={19} strokeWidth={2.5} />
                    فاتورة شراء جديدة
                </button>
            </div>

            <form
                onSubmit={handleSearch}
                className="rounded-xl border border-[#DAD2C7] bg-white p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
            >
                <div className="mb-4 flex items-center gap-2">
                    <Filter size={19} className="text-[#0F766E]" />
                    <h2 className="text-base font-extrabold text-[#1C1917]">
                        البحث والتصفية
                    </h2>
                </div>

                <div className="flex flex-wrap items-end gap-4">
                    <div className="min-w-[200px] flex-1">
                        <label className="mb-2 block text-sm font-extrabold text-[#57534E]">
                            رقم الفاتورة
                        </label>

                        <input
                            ref={searchRef}
                            type="text"
                            value={invoiceNo}
                            onChange={event => {
                                setInvoiceNo(event.target.value)
                                setCurrentPage(1)
                            }}
                            onKeyDown={event => {
                                if (event.key === "Tab" && !event.shiftKey) {
                                    event.preventDefault()
                                    addButtonRef.current?.focus()
                                }
                            }}
                            placeholder="ابحث برقم الفاتورة..."
                            className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] outline-none transition-colors placeholder:font-semibold placeholder:text-[#A8A29E] focus:border-[#0F766E] focus:bg-white"
                        />
                    </div>

                    <div className="relative min-w-[200px] flex-1">
                        <label className="mb-2 block text-sm font-extrabold text-[#57534E]">
                            تاريخ الفاتورة
                        </label>

                        <button
                            type="button"
                            onClick={() => {
                                if (invoiceDate) {
                                    const selectedDate = getDateFromValue(invoiceDate)

                                    setCalendarMonth(
                                        new Date(
                                            selectedDate.getFullYear(),
                                            selectedDate.getMonth(),
                                            1
                                        )
                                    )
                                }

                                setCalendarOpen(!calendarOpen)
                            }}
                            className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-right text-base font-bold outline-none transition-colors hover:border-[#0F766E]"
                        >
                            <span className={invoiceDate ? "text-[#1C1917]" : "text-[#A8A29E]"}>
                                {invoiceDate
                                    ? getDateFromValue(invoiceDate).toLocaleDateString("ar-EG")
                                    : "اختر تاريخ الفاتورة"}
                            </span>

                            <CalendarDays size={20} className="text-[#78716C]" />
                        </button>

                        {calendarOpen && (
                            <div className="absolute right-0 top-full z-50 mt-2 w-[320px] rounded-xl border border-[#DAD2C7] bg-white p-4 shadow-[0_12px_35px_rgba(0,0,0,0.15)]">
                                <div className="mb-4 flex items-center justify-between">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCalendarMonth(new Date(year, month - 1, 1))
                                        }
                                        className="rounded-lg p-2 text-[#57534E] transition-colors hover:bg-[#F6F3EC] hover:text-[#0F766E]"
                                    >
                                        <ChevronLeft size={20} />
                                    </button>

                                    <select
                                        value={month}
                                        onChange={event =>
                                            setCalendarMonth(
                                                new Date(year, Number(event.target.value), 1)
                                            )
                                        }
                                        className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2 text-sm font-bold text-[#1C1917] outline-none focus:border-[#0F766E]"
                                    >
                                        {Array.from({ length: 12 }, (_, index) => (
                                            <option key={index} value={index}>
                                                {new Date(2026, index, 1).toLocaleDateString(
                                                    "ar-EG",
                                                    { month: "long" }
                                                )}
                                            </option>
                                        ))}
                                    </select>

                                    <select
                                        value={year}
                                        onChange={event =>
                                            setCalendarMonth(
                                                new Date(Number(event.target.value), month, 1)
                                            )
                                        }
                                        className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2 text-sm font-bold text-[#1C1917] outline-none focus:border-[#0F766E]"
                                    >
                                        {Array.from(
                                            { length: 31 },
                                            (_, index) => new Date().getFullYear() - 15 + index
                                        ).map(itemYear => (
                                            <option key={itemYear} value={itemYear}>
                                                {itemYear}
                                            </option>
                                        ))}
                                    </select>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCalendarMonth(new Date(year, month + 1, 1))
                                        }
                                        className="rounded-lg p-2 text-[#57534E] transition-colors hover:bg-[#F6F3EC] hover:text-[#0F766E]"
                                    >
                                        <ChevronRight size={20} />
                                    </button>
                                </div>

                                <div className="mb-2 grid grid-cols-7 gap-1">
                                    {weekdays.map(day => (
                                        <div
                                            key={day}
                                            className="py-2 text-center text-xs font-extrabold text-[#78716C]"
                                        >
                                            {day.slice(0, 2)}
                                        </div>
                                    ))}
                                </div>

                                <div className="grid grid-cols-7 gap-1">
                                    {Array.from(
                                        { length: firstDay },
                                        (_, index) => (
                                            <div key={`empty-${index}`} />
                                        )
                                    )}

                                    {calendarDays.map(day => {
                                        const dateValue = formatDateValue(
                                            new Date(year, month, day)
                                        )
                                        const selected = invoiceDate === dateValue
                                        const today =
                                            formatDateValue(new Date()) === dateValue

                                        return (
                                            <button
                                                key={day}
                                                type="button"
                                                onClick={() => handleSelectDate(day)}
                                                className={`h-9 rounded-lg text-sm font-bold transition-colors ${
                                                    selected
                                                        ? "bg-[#0F766E] text-white"
                                                        : today
                                                          ? "border border-[#0F766E] text-[#0F766E]"
                                                          : "text-[#57534E] hover:bg-[#CDEEE5] hover:text-[#0F766E]"
                                                }`}
                                            >
                                                {day}
                                            </button>
                                        )
                                    })}
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-[#EAE5DC] pt-3">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setCalendarMonth(
                                                new Date(
                                                    new Date().getFullYear(),
                                                    new Date().getMonth(),
                                                    1
                                                )
                                            )
                                            setInvoiceDate(formatDateValue(new Date()))
                                            setCurrentPage(1)
                                            setCalendarOpen(false)
                                        }}
                                        className="text-sm font-extrabold text-[#0F766E] hover:text-[#115E59]"
                                    >
                                        اليوم
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setInvoiceDate("")
                                            setCurrentPage(1)
                                            setCalendarOpen(false)
                                        }}
                                        className="text-sm font-extrabold text-red-600 hover:text-red-700"
                                    >
                                        مسح التاريخ
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="min-w-[180px] flex-1">
                        <label className="mb-2 block text-sm font-extrabold text-[#57534E]">
                            حالة المخزون
                        </label>

                        <select
                            value={status}
                            onChange={event => {
                                setStatus(
                                    event.target.value as "" | "depleted" | "remaining"
                                )
                                setCurrentPage(1)
                            }}
                            className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] outline-none transition-colors focus:border-[#0F766E]"
                        >
                            <option value="">كل الفواتير</option>
                            <option value="remaining">متبقي بها مخزون</option>
                            <option value="depleted">مخزونها مستنفد</option>
                        </select>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <Search size={18} />
                        بحث
                    </button>

                    <button
                        type="button"
                        onClick={handleResetSearch}
                        disabled={loading}
                        className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3 text-sm font-extrabold text-[#57534E] transition-colors hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <RotateCcw size={17} />
                        مسح البحث
                    </button>
                </div>
            </form>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center font-bold text-red-700">
                    {error}
                </div>
            )}

            <div className="flex items-center justify-between">
                <p className="text-base font-extrabold text-[#57534E]">
                    عدد الفواتير:
                    <span className="mr-2 text-[#0F766E]">
                        {total.toLocaleString("en-US")}
                    </span>
                </p>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
                <div className="overflow-x-auto">
                    {loading ? (
                        <Loader force contained />
                    ) : (
                        <table className="w-full min-w-[750px] text-center">
                            <thead className="bg-[#F6F3EC] text-[#1C1917]">
                                <tr>
                                    <th className="px-6 py-4 text-base font-extrabold">
                                        رقم الفاتورة
                                    </th>

                                    <th className="px-6 py-4 text-base font-extrabold">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSortOrder(current =>
                                                    current === "newest" ? "oldest" : "newest"
                                                )
                                                setCurrentPage(1)
                                            }}
                                            className="inline-flex cursor-pointer items-center gap-2"
                                        >
                                            تاريخ الفاتورة
                                            {sortOrder === "newest" ? (
                                                <ArrowDown size={17} className="text-[#0F766E]" />
                                            ) : (
                                                <ArrowUp size={17} className="text-[#0F766E]" />
                                            )}
                                        </button>
                                    </th>

                                    <th className="px-6 py-4 text-base font-extrabold">
                                        عدد التصنيفات
                                    </th>

                                    <th className="px-6 py-4 text-base font-extrabold">
                                        الإجمالي
                                    </th>

                                    <th className="px-6 py-4 text-base font-extrabold">
                                        الإجراءات
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-[#EAE5DC]">
                                {invoices.length > 0 ? (
                                    invoices.map(inv => (
                                        <tr
                                            key={inv.id}
                                            className={`transition-colors ${
                                                inv.isDepleted
                                                    ? "bg-red-50 hover:bg-red-100"
                                                    : "hover:bg-[#FAF7F2]"
                                            }`}
                                        >
                                            <td className="whitespace-nowrap px-6 py-4 text-base font-extrabold tabular-nums text-[#1C1917]">
                                                {inv.invoiceNo}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-base font-bold text-[#57534E]">
                                                {new Date(inv.invoiceDate).toLocaleDateString("ar-EG")}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-base font-bold text-[#57534E]">
                                                {inv.items.length}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4 text-base font-extrabold tabular-nums text-[#0F766E]">
                                                {inv.total === null
                                                    ? "غير معروف"
                                                    : inv.total.toFixed(2)}
                                            </td>

                                            <td className="whitespace-nowrap px-6 py-4">
                                                <div className="flex justify-center gap-2">
                                                    <Link
                                                        to={`/invoices/purchase/edit/${inv.id}`}
                                                        className="flex items-center gap-1.5 rounded-lg border border-[#C7DDF5] bg-[#EFF6FF] px-4 py-2 text-sm font-extrabold text-[#2563A6] transition-colors hover:bg-[#DBEAFE]"
                                                    >
                                                        <Pencil size={16} />
                                                        تعديل
                                                    </Link>

                                                    <button
                                                        onClick={() => handleDelete(inv.id)}
                                                        disabled={deletingId === inv.id}
                                                        className="flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-extrabold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {deletingId === inv.id ? (
                                                            <>
                                                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-red-300 border-t-red-600" />
                                                                جاري...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Trash2 size={16} />
                                                                حذف
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8">
                                            <NoData
                                                icon={
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        width="48"
                                                        height="48"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                                        <polyline points="14 2 14 8 20 8" />
                                                        <line x1="16" y1="13" x2="8" y2="13" />
                                                        <line x1="16" y1="17" x2="8" y2="17" />
                                                        <polyline points="10 9 9 9 8 9" />
                                                    </svg>
                                                }
                                                message={
                                                    invoiceNo || invoiceDate || status
                                                        ? "لا توجد فواتير مطابقة للبحث"
                                                        : "لا توجد فواتير شراء"
                                                }
                                            />
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {!loading && total > 0 && (
                <div className="rounded-xl border border-[#DAD2C7] bg-white px-4 py-3 shadow-sm">
                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        total={total}
                        onPageChange={handlePageChange}
                        isRtl
                    />
                </div>
            )}
        </div>
    )
}
