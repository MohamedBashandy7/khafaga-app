
import { useWorkers } from "../../Hooks/useWorkers"
import Loader from "../../shared/loading"
import NoData from "../../shared/nodata"
import Pagination from "../../shared/Pagination"
import { useEffect, useRef, useState } from "react"
import { useNavigate, useLocation, Link } from "react-router-dom"
import {
    confirmDelete,
    showError,
    showSuccess
} from "../../../../services/sweetAlert"
import { RotateCcw, Plus, Pencil, Trash2, Search, DollarSign } from "lucide-react"

export function GetAllWorkers() {
    const {
        workers,
        total,
        totalPages,
        loading,
        error,
        fetchWorkers
    } = useWorkers()

    const navigate = useNavigate()
    const location = useLocation()

    const searchRef = useRef<HTMLInputElement>(null)
    const addButtonRef = useRef<HTMLButtonElement>(null)

    const [deletingId, setDeletingId] = useState<number | null>(null)
    const [searchInput, setSearchInput] = useState("")
    const [currentPage, setCurrentPage] = useState(1)

    const itemsPerPage = 10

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
    }, [location.key])

    useEffect(() => {
        fetchWorkers(currentPage, itemsPerPage, searchInput.trim())
    }, [fetchWorkers, currentPage, searchInput])

    const handleResetSearch = () => {
        setSearchInput("")
        setCurrentPage(1)

        requestAnimationFrame(() => {
            searchRef.current?.focus()
        })
    }

    const handleDelete = async (id: number) => {
        const confirmed = await confirmDelete()
        if (!confirmed) return

        setDeletingId(id)

        try {
            const result = await window.electron.workers.deleteWorker(id)

            if (result.success) {
                await showSuccess("تم حذف العامل بنجاح")

                const nextTotal = total - 1
                const nextTotalPages = Math.ceil(nextTotal / itemsPerPage)
                const nextPage = Math.min(
                    currentPage,
                    Math.max(nextTotalPages, 1)
                )

                if (nextPage !== currentPage) {
                    setCurrentPage(nextPage)
                } else {
                    await fetchWorkers(
                        currentPage,
                        itemsPerPage,
                        searchInput.trim()
                    )
                }
            } else {
                showError(result.message || "فشل حذف العامل")
            }
        } catch {
            showError("حدث خطأ أثناء حذف العامل")
        } finally {
            setDeletingId(null)
        }
    }

    if (error && !loading) {
        return (
            <div
                className="min-h-full bg-[#FAF7F2] p-6"
                dir="rtl"
                style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
            >
                <div className="mb-6">
                    <h1 className="text-2xl font-extrabold text-[#1C1917]">
                        العمال
                    </h1>
                </div>

                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center font-bold text-red-700">
                    {error}
                </div>
            </div>
        )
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
                        العمال
                    </h1>
                </div>

                <button
                    ref={addButtonRef}
                    onClick={() => navigate("/workers/add")}
                    className="flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-all hover:bg-[#115E59] active:scale-[0.98]"
                >
                    <Plus size={19} strokeWidth={2.5} />
                    إضافة عامل جديد
                </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#DAD2C7] bg-white p-4 shadow-[0_4px_16px_rgba(0,0,0,0.04)]">
                <div className="relative min-w-[220px] flex-1">
                    <Search
                        size={20}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-[#78716C]"
                    />
                    <input
                        ref={searchRef}
                        type="text"
                        value={searchInput}
                        onChange={event => {
                            setSearchInput(event.target.value)
                            setCurrentPage(1)
                        }}
                        onKeyDown={event => {
                            if (event.key === "Tab" && !event.shiftKey) {
                                event.preventDefault()
                                addButtonRef.current?.focus()
                            }
                        }}
                        placeholder="ابحث باسم العامل أو رقم الهاتف..."
                        className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] py-3 pr-12 pl-4 text-base font-bold text-[#1C1917] outline-none transition-colors placeholder:font-semibold placeholder:text-[#A8A29E] focus:border-[#0F766E] focus:bg-white"
                    />
                </div>

                <button
                    type="button"
                    onClick={handleResetSearch}
                    disabled={!searchInput}
                    className="flex items-center justify-center gap-2 rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-5 py-3 text-sm font-extrabold text-[#57534E] transition-colors hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RotateCcw size={17} />
                    مسح البحث
                </button>
            </div>

            {loading ? (
                <Loader force contained />
            ) : (
                <>
                    {error ? (
                        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center font-bold text-red-700">
                            {error}
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center justify-between">
                                <p className="text-base font-extrabold text-[#57534E]">
                                    عدد العمال:
                                    <span className="mr-2 text-[#0F766E]">
                                        {total.toLocaleString("en-US")}
                                    </span>
                                </p>
                            </div>

                            <div className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.05)]">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[800px] text-center">
                                        <thead className="bg-[#F6F3EC] text-[#1C1917]">
                                            <tr>
                                                <th className="px-6 py-4 text-base font-extrabold">اسم العامل</th>
                                                <th className="px-6 py-4 text-base font-extrabold">رقم الهاتف</th>
                                                <th className="px-6 py-4 text-base font-extrabold">الإجراءات</th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#EAE5DC]">
                                            {workers.length > 0 ? (
                                                workers.map(worker => (
                                                    <tr key={worker.id} className="transition-colors hover:bg-[#FAF7F2]">
                                                        <td className="whitespace-nowrap px-6 py-4 text-base font-extrabold text-[#1C1917]">
                                                            {worker.name}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-4 text-base font-bold tabular-nums text-[#57534E]">
                                                            {worker.phone}
                                                        </td>
                                                        <td className="whitespace-nowrap px-6 py-4">
                                                            <div className="flex justify-center gap-2">
                                                                <Link
                                                                    to={`/workers/${worker.id}/prices`}
                                                                    className="flex items-center gap-1.5 rounded-lg border border-[#A7DCCF] bg-[#E8F7F2] px-4 py-2 text-sm font-extrabold text-[#0F766E] transition-colors hover:bg-[#D5F0E8]"
                                                                >
                                                                    <DollarSign size={16} />
                                                                    أسعار العامل
                                                                </Link>

                                                                <Link
                                                                    to={`/workers/edit/${worker.id}`}
                                                                    className="flex items-center gap-1.5 rounded-lg border border-[#C7DDF5] bg-[#EFF6FF] px-4 py-2 text-sm font-extrabold text-[#2563A6] transition-colors hover:bg-[#DBEAFE]"
                                                                >
                                                                    <Pencil size={16} />
                                                                    تعديل
                                                                </Link>

                                                                <button
                                                                    onClick={() => handleDelete(worker.id)}
                                                                    disabled={deletingId === worker.id}
                                                                    className="flex items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-extrabold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:cursor-not-allowed disabled:opacity-50"
                                                                >
                                                                    {deletingId === worker.id ? (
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
                                                    <td colSpan={3} className="px-6 py-8">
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
                                                                    <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                                                    <circle cx="10" cy="7" r="4" />
                                                                    <path d="M20 8v6" />
                                                                    <path d="M23 11h-6" />
                                                                </svg>
                                                            }
                                                            message={
                                                                searchInput.trim()
                                                                    ? "لا توجد نتائج مطابقة للبحث"
                                                                    : "لا يوجد عمال"
                                                            }
                                                        />
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {total > 0 && (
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
                    )}
                </>
            )}
        </div>
    )
}
