
import { useEffect, useRef, useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { useWorkers } from "../../Hooks/useWorkers"
import Loader from "../../shared/loading"
import NoData from "../../shared/nodata"
import Pagination from "../../shared/Pagination"
import { Search, RotateCcw, Users, Phone, FileText } from "lucide-react"

export function GetAllWorkerReports() {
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

    const [searchInput, setSearchInput] = useState("")
    const [currentPage, setCurrentPage] = useState(1)

    const itemsPerPage = 12

    useEffect(() => {
        fetchWorkers(currentPage, itemsPerPage, searchInput.trim())
    }, [fetchWorkers, currentPage, searchInput])

    useEffect(() => {
        searchRef.current?.focus()
    }, [location.key])

    const handleResetSearch = () => {
        setSearchInput("")
        setCurrentPage(1)

        requestAnimationFrame(() => {
            searchRef.current?.focus()
        })
    }

    return (
        <div
            className="min-h-full space-y-6 bg-[#FAF7F2] p-5"
            dir="rtl"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div>
                <h1 className="text-2xl font-extrabold text-[#1C1917]">
                    بلاغات العمال
                </h1>
                <p className="mt-1 text-sm font-semibold text-[#78716C]">
                    اختر العامل لعرض جميع البلاغات الخاصة به
                </p>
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
            ) : error ? (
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

                    {workers.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {workers.map(worker => (
                                <button
                                    key={worker.id}
                                    type="button"
                                    onClick={() =>
                                        navigate(`/worker-reports/${worker.id}`)
                                    }
                                    className="group rounded-xl border border-[#DAD2C7] bg-white p-5 text-right shadow-[0_4px_16px_rgba(0,0,0,0.04)] transition-all hover:-translate-y-1 hover:border-[#0F766E] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#E8F7F2] text-[#0F766E] transition-colors group-hover:bg-[#CDEEE5]">
                                            <Users size={27} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <h2 className="truncate text-lg font-extrabold text-[#1C1917]">
                                                {worker.name}
                                            </h2>
                                        </div>
                                    </div>

                                    <div className="mt-5 flex items-center justify-between border-t border-[#EAE5DC] pt-4">
                                        <div className="flex items-center gap-2 text-sm font-bold text-[#57534E]">
                                            <Phone size={17} className="text-[#0F766E]" />
                                            <span dir="ltr">{worker.phone}</span>
                                        </div>

                                        <span className="flex items-center gap-1.5 text-sm font-extrabold text-[#0F766E]">
                                            <FileText size={17} />
                                            عرض البلاغات
                                        </span>
                                    </div>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-[#DAD2C7] bg-white px-6 py-10">
                            <NoData
                                icon={<Users size={48} />}
                                message={
                                    searchInput.trim()
                                        ? "لا توجد نتائج مطابقة للبحث"
                                        : "لا يوجد عمال"
                                }
                            />
                        </div>
                    )}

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
        </div>
    )
}
