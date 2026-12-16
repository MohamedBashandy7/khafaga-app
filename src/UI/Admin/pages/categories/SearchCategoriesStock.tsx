
import { useState, useRef, useEffect } from "react"
import NoData from "../../shared/nodata"
import Loader from "../../shared/loading"
import { SearchX } from "lucide-react"

export function SearchCategoriesStock() {
    const [searchInput, setSearchInput] = useState("")
    const [categories, setCategories] = useState<StockCategory[]>([])
    const [loading, setLoading] = useState(false)
    const [searched, setSearched] = useState(false)
    const [error, setError] = useState("")
    const [success, setSuccess] = useState("")
    const [deductAmounts, setDeductAmounts] = useState<Record<string, string>>({})
    const [processing, setProcessing] = useState<string | null>(null)

    const searchInputRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        const frame = requestAnimationFrame(() => {
            searchInputRef.current?.focus()
        })

        return () => cancelAnimationFrame(frame)
    }, [])

    const loadCategories = async (search: string) => {
        const result =
            await window.electron.categories.searchCategoriesStock(search)

        if (result.success) {
            setCategories(result.data)
            return true
        }

        setCategories([])
        setError(result.message || "فشل البحث عن الصنف")
        return false
    }

    const handleSearch = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        const search = searchInput.trim()

        if (!search) {
            setCategories([])
            setSearched(false)
            setError("")
            setSuccess("")
            return
        }

        setLoading(true)
        setError("")
        setSuccess("")
        setSearched(true)

        try {
            await loadCategories(search)
        } catch {
            setCategories([])
            setError("حدث خطأ أثناء البحث عن الصنف")
        } finally {
            setLoading(false)
        }
    }

    const handleReset = () => {
        setSearchInput("")
        setCategories([])
        setSearched(false)
        setError("")
        setSuccess("")
        setDeductAmounts({})

        requestAnimationFrame(() => {
            searchInputRef.current?.focus()
        })
    }

    const handleDeduct = async (
        invoice: StockInvoice,
        categoryCode: string
    ) => {
        const key = `${categoryCode}-${invoice.invoiceId}`
        const amount = Number(deductAmounts[key])

        if (!Number.isFinite(amount) || amount <= 0) {
            setError("أدخل كمية صحيحة أكبر من صفر")
            setSuccess("")
            return
        }

        if (
            invoice.isClosed === 1 ||
            invoice.hasUnknownQuantity === 1 ||
            invoice.remainingQuantity === null
        ) {
            setError("لا يمكن الخصم من هذا الصنف")
            setSuccess("")
            return
        }

        if (amount > invoice.remainingQuantity) {
            setError("الكمية المراد خصمها أكبر من الكمية المتبقية")
            setSuccess("")
            return
        }

        setProcessing(key)
        setError("")
        setSuccess("")

        try {
            const result = await window.electron.invoicesPurchase.deduct(
                String(invoice.invoiceId),
                categoryCode,
                amount
            )

            if (!result.success) {
                setError(result.message || "فشل خصم الكمية")
                return
            }

            setDeductAmounts(previous => ({
                ...previous,
                [key]: ""
            }))

            await loadCategories(searchInput.trim())
            setSuccess(result.message || "تم خصم الكمية بنجاح")
        } catch {
            setError("حدث خطأ أثناء خصم الكمية")
        } finally {
            setProcessing(null)
        }
    }

    const handleClose = async (
        invoice: StockInvoice,
        categoryCode: string
    ) => {
        const key = `${categoryCode}-${invoice.invoiceId}`

        setProcessing(key)
        setError("")
        setSuccess("")

        try {
            const result = await window.electron.invoicesPurchase.closeCategory(
                String(invoice.invoiceId),
                categoryCode
            )

            if (!result.success) {
                setError(result.message || "فشل إنهاء الصنف")
                return
            }

            setDeductAmounts(previous => ({
                ...previous,
                [key]: ""
            }))

            setCategories(previous =>
                previous.map(category => {
                    if (category.code !== categoryCode) {
                        return category
                    }

                    return {
                        ...category,
                        invoiceCount: Math.max(0, category.invoiceCount - 1),
                        availableQuantity: Math.max(
                            0,
                            category.availableQuantity -
                                (invoice.remainingQuantity ?? 0)
                        ),
                        unknownQuantityInvoices: Math.max(
                            0,
                            category.unknownQuantityInvoices -
                                (invoice.hasUnknownQuantity === 1 ? 1 : 0)
                        ),
                        invoices: category.invoices.map(item =>
                            item.invoiceId === invoice.invoiceId
                                ? {
                                      ...item,
                                      remainingQuantity: 0,
                                      isClosed: 1,
                                      hasUnknownQuantity: 0
                                  }
                                : item
                        )
                    }
                })
            )

            setSuccess(result.message || "تم إنهاء الصنف بنجاح")
        } catch {
            setError("حدث خطأ أثناء إنهاء الصنف")
        } finally {
            setProcessing(null)
        }
    }

    return (
        <div className="min-h-full p-4 md:p-6" dir="rtl">
            <div className="mb-6">
                <h1 className="text-2xl font-extrabold text-[#1C1917]">
                    بحث الأصناف
                </h1>
                <p className="mt-1 text-sm font-semibold text-[#78716C]">
                    البحث عن الأصناف ومعرفة الكميات والفواتير المرتبطة بها
                </p>
            </div>

            <form
                onSubmit={handleSearch}
                className="mb-5 flex flex-wrap gap-3 rounded-xl border border-[#DAD2C7] bg-white p-4 shadow-[0_4px_14px_rgba(0,0,0,0.04)]"
            >
                <input
                    ref={searchInputRef}
                    type="text"
                    value={searchInput}
                    onChange={event => setSearchInput(event.target.value)}
                    placeholder="ابحث بكود الصنف أو اسمه..."
                    className="min-w-[200px] flex-1 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] outline-none transition placeholder:text-[#78716C] placeholder:font-bold focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                />

                <button
                    type="submit"
                    disabled={loading}
                    className="min-w-28 cursor-pointer rounded-lg bg-[#0F766E] px-6 py-3 text-base font-extrabold text-white transition hover:bg-[#0B625B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? "جاري البحث..." : "بحث"}
                </button>

                <button
                    type="button"
                    onClick={handleReset}
                    className="cursor-pointer rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3 text-base font-extrabold text-[#57534E] transition hover:bg-[#EDE8DE]"
                >
                    مسح البحث
                </button>
            </form>

            {error && (
                <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm font-bold text-red-700">
                    {error}
                </div>
            )}

            {success && (
                <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-center text-sm font-bold text-green-700">
                    {success}
                </div>
            )}

            {loading && <Loader force contained />}

            {!loading && searched && !error && categories.length === 0 && (
                <div className="rounded-xl border border-[#DAD2C7] bg-white p-8 shadow-[0_4px_14px_rgba(0,0,0,0.04)]">
                    <NoData
                        icon={<SearchX size={48} />}
                        message="لا توجد أصناف مطابقة للبحث"
                    />
                </div>
            )}

            {!loading && categories.length > 0 && (
                <div className="space-y-5">
                    {categories.map(category => (
                        <div
                            key={category.code}
                            className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
                        >
                            <div className="border-b border-[#DAD2C7] bg-[#F6F3EC] p-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-xl font-extrabold text-[#1C1917]">
                                            {category.name}
                                        </h2>
                                        <p className="mt-1 text-sm font-bold text-[#78716C]">
                                            كود الصنف: {category.code}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-3">
                                <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                    <p className="text-center text-sm font-bold text-[#78716C]">
                                        عدد فواتير الشراء
                                    </p>
                                    <p className="mt-2 text-center text-2xl font-extrabold text-[#0F766E]">
                                        {category.invoiceCount}
                                    </p>
                                </div>

                                <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                    <p className="text-center text-sm font-bold text-[#78716C]">
                                        إجمالي الكمية المتاحة
                                    </p>
                                    <p className="mt-2 text-center text-2xl font-extrabold text-green-700">
                                        {category.availableQuantity}
                                    </p>
                                </div>

                                <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                    <p className="text-center text-sm font-bold text-[#78716C]">
                                        عدد الفواتير بكمية مجهولة
                                    </p>
                                    <p className="mt-2 text-center text-2xl font-extrabold text-[#D97706]">
                                        {category.unknownQuantityInvoices}
                                    </p>
                                </div>
                            </div>

                            <div className="px-5 pb-5">
                                <h3 className="mb-3 text-base font-extrabold text-[#1C1917]">
                                    فواتير الشراء
                                </h3>

                                <div className="overflow-x-auto rounded-lg border border-[#DAD2C7]">
                                    <table className="w-full min-w-[1050px] text-center text-[#1C1917]">
                                        <thead className="bg-[#F6F3EC]">
                                            <tr>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    رقم الفاتورة
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    تاريخ الفاتورة
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    الكمية الأصلية
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    الكمية المتبقية
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    الحالة
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    خصم كمية
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold">
                                                    الإجراءات
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#E7E0D6]">
                                            {category.invoices.map(invoice => {
                                                const key = `${category.code}-${invoice.invoiceId}`
                                                const isClosed = invoice.isClosed === 1
                                                const isUnknown = invoice.hasUnknownQuantity === 1
                                                const isProcessing = processing === key

                                                return (
                                                    <tr
                                                        key={invoice.invoiceId}
                                                        className={`transition-colors ${
                                                            isClosed
                                                                ? "bg-red-50"
                                                                : "hover:bg-[#FAF7F2]"
                                                        }`}
                                                    >
                                                        <td className="px-4 py-4 text-sm font-bold">
                                                            {invoice.invoiceNo}
                                                        </td>

                                                        <td className="px-4 py-4 text-sm font-semibold text-[#57534E]">
                                                            {invoice.invoiceDate}
                                                        </td>

                                                        <td className="px-4 py-4 text-sm font-semibold">
                                                            {isUnknown
                                                                ? "كمية غير معروفة"
                                                                : invoice.quantity ?? 0}
                                                        </td>

                                                        <td className="px-4 py-4 text-sm font-extrabold">
                                                            {isClosed
                                                                ? 0
                                                                : isUnknown
                                                                    ? "غير معروفة"
                                                                    : invoice.remainingQuantity ?? 0}
                                                        </td>

                                                        <td className="px-4 py-4 text-sm">
                                                            {isClosed ? (
                                                                <span className="inline-flex rounded-full border border-red-200 bg-red-50 px-3 py-1 font-extrabold text-red-700">
                                                                    منتهي
                                                                </span>
                                                            ) : (
                                                                <span className="inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1 font-extrabold text-green-700">
                                                                    مفتوح
                                                                </span>
                                                            )}
                                                        </td>

                                                        <td className="px-4 py-4">
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                step="any"
                                                                value={deductAmounts[key] ?? ""}
                                                                disabled={
                                                                    isClosed ||
                                                                    isUnknown ||
                                                                    isProcessing
                                                                }
                                                                onChange={event =>
                                                                    setDeductAmounts(previous => ({
                                                                        ...previous,
                                                                        [key]: event.target.value
                                                                    }))
                                                                }
                                                                onWheel={event => event.currentTarget.blur()}
                                                                placeholder="الكمية"
                                                                className="w-28 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-sm font-bold text-[#1C1917] outline-none transition placeholder:text-[#78716C] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 disabled:cursor-not-allowed disabled:bg-[#F6F3EC] disabled:opacity-50"
                                                            />
                                                        </td>

                                                        <td className="px-4 py-4">
                                                            <div className="flex flex-wrap justify-center gap-2">
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        isClosed ||
                                                                        isUnknown ||
                                                                        isProcessing
                                                                    }
                                                                    onClick={() =>
                                                                        handleDeduct(invoice, category.code)
                                                                    }
                                                                    className="min-w-16 rounded-lg bg-[#CDEEE5] px-4 py-2 text-sm font-extrabold text-[#0F766E] transition hover:bg-[#B8E5D9] disabled:cursor-not-allowed disabled:opacity-40"
                                                                >
                                                                    {isProcessing
                                                                        ? "جاري التنفيذ..."
                                                                        : "حفظ"}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    disabled={isClosed || isProcessing}
                                                                    onClick={() =>
                                                                        handleClose(invoice, category.code)
                                                                    }
                                                                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-extrabold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                                >
                                                                    إنهاء
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
