
import { useEffect, useState, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import DatePicker, { registerLocale } from "react-datepicker"
import { format, parseISO } from "date-fns"
import { ar } from "date-fns/locale"
import "react-datepicker/dist/react-datepicker.css"
import { showError, showSuccess } from "../../../../../services/sweetAlert"
import Loader from "../../../shared/loading"
import { SearchableDropdown } from "../../../shared/SearchableDropdown"

registerLocale("ar", ar)

type CategoryOption = {
    _id: string
    name: string
}

interface InvoiceFormItem {
    categoryCode: string
    quantity: string
    price: string
}

export function EditInvoicePurchase() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const [invoiceNo, setInvoiceNo] = useState("")
    const [invoiceDate, setInvoiceDate] = useState("")
    const [items, setItems] = useState<InvoiceFormItem[]>([])
    const [categories, setCategories] = useState<CategoryOption[]>([])
    const [errors, setErrors] = useState<FieldError[]>([])
    const [loading, setLoading] = useState(false)
    const [dataLoading, setDataLoading] = useState(true)
    const [focusCategoryIndex, setFocusCategoryIndex] = useState<number | null>(null)

    const addItemButtonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        ;(async () => {
            try {
                if (!id) {
                    showError("رقم الفاتورة غير صحيح")
                    navigate("/invoices/purchase")
                    return
                }

                const [invoiceResult, categoriesResult] = await Promise.all([
                    window.electron.invoicesPurchase.get(id),
                    window.electron.categories.getAllCategories(1, 1000)
                ])

                if (categoriesResult.success) {
                    setCategories(
                        categoriesResult.data.map(category => ({
                            _id: category.code,
                            name: `${category.code} - ${category.name}`
                        }))
                    )
                } else {
                    showError(categoriesResult.message || "فشل جلب التصنيفات")
                }

                if (!invoiceResult.success || !invoiceResult.data) {
                    showError(invoiceResult.message || "فشل جلب بيانات الفاتورة")
                    navigate("/invoices/purchase")
                    return
                }

                const invoice = invoiceResult.data

                setInvoiceNo(invoice.invoiceNo)
                setInvoiceDate(invoice.invoiceDate)
                setItems(
                    invoice.items.map(item => ({
                        categoryCode: item.categoryCode,
                        quantity: item.quantity === null ? "" : String(item.quantity),
                        price: String(item.price)
                    }))
                )
            } catch {
                showError("فشل تحميل بيانات الفاتورة")
                navigate("/invoices/purchase")
            } finally {
                setDataLoading(false)
            }
        })()
    }, [id, navigate])

    useEffect(() => {
        if (dataLoading) return

        const frame = requestAnimationFrame(() => {
            addItemButtonRef.current?.focus()
        })

        return () => cancelAnimationFrame(frame)
    }, [dataLoading])

    const addItem = () => {
        setItems(prev => [
            ...prev,
            {
                categoryCode: "",
                quantity: "",
                price: ""
            }
        ])
        setErrors([])
    }

    const addItemAndFocus = () => {
        const newIndex = items.length

        setItems(prev => [
            ...prev,
            {
                categoryCode: "",
                quantity: "",
                price: ""
            }
        ])

        setFocusCategoryIndex(newIndex)
        setErrors([])
    }

    const removeItem = (index: number) => {
        setItems(prev => prev.filter((_, i) => i !== index))
        setErrors([])
    }

    const updateItemField = (
        index: number,
        field: keyof InvoiceFormItem,
        value: string
    ) => {
        setItems(prev =>
            prev.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          [field]: value
                      }
                    : item
            )
        )
        setErrors([])
    }

    const total = items.reduce(
        (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.price) || 0),
        0
    )

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault()

        const newErrors: FieldError[] = []

        if (!invoiceNo.trim()) {
            newErrors.push({
                type: "field",
                value: invoiceNo,
                msg: "رقم الفاتورة مطلوب",
                path: "invoiceNo",
                location: "body"
            })
        }

        if (!invoiceDate) {
            newErrors.push({
                type: "field",
                value: invoiceDate,
                msg: "تاريخ الفاتورة مطلوب",
                path: "invoiceDate",
                location: "body"
            })
        }

        if (items.length === 0) {
            newErrors.push({
                type: "field",
                value: "",
                msg: "يجب إضافة تصنيف واحد على الأقل",
                path: "items",
                location: "body"
            })
        } else {
            items.forEach((item, index) => {
                const quantity = Number(item.quantity)
                const price = Number(item.price)

                if (!item.categoryCode) {
                    newErrors.push({
                        type: "field",
                        value: "",
                        msg: `يجب اختيار تصنيف في الصف ${index + 1}`,
                        path: `items[${index}].categoryCode`,
                        location: "body"
                    })
                }

                if (
                    item.quantity.trim() === "" ||
                    !Number.isFinite(quantity) ||
                    quantity <= 0
                ) {
                    newErrors.push({
                        type: "field",
                        value: item.quantity,
                        msg: `الكمية في الصف ${index + 1} يجب أن تكون أكبر من صفر`,
                        path: `items[${index}].quantity`,
                        location: "body"
                    })
                }

                if (
                    item.price.trim() === "" ||
                    !Number.isFinite(price) ||
                    price < 0
                ) {
                    newErrors.push({
                        type: "field",
                        value: item.price,
                        msg: `السعر في الصف ${index + 1} غير صحيح`,
                        path: `items[${index}].price`,
                        location: "body"
                    })
                }
            })
        }

        if (newErrors.length > 0) {
            setErrors(newErrors)
            return
        }

        if (!id) {
            showError("رقم الفاتورة غير صحيح")
            return
        }

        setLoading(true)
        setErrors([])

        try {
            const submitItems: InvoicePurchaseSubmitItem[] = items.map(item => ({
                categoryCode: item.categoryCode,
                quantity: Number(item.quantity),
                price: Number(item.price)
            }))

            const result = await window.electron.invoicesPurchase.update(
                id,
                invoiceNo.trim(),
                invoiceDate,
                submitItems
            )

            if (result.success) {
                showSuccess("تم تحديث الفاتورة بنجاح")
                navigate("/invoices/purchase")
            } else if (result.errors?.length) {
                setErrors(result.errors)
            } else {
                showError(result.message || "فشل تحديث الفاتورة")
            }
        } catch {
            showError("فشل تحديث الفاتورة")
        } finally {
            setLoading(false)
        }
    }

    if (dataLoading) {
        return <Loader force contained />
    }

    const invoiceNoError = errors.find(error => error.path === "invoiceNo")?.msg
    const invoiceDateError = errors.find(error => error.path === "invoiceDate")?.msg
    const itemsError = errors.find(error => error.path === "items")?.msg

    return (
        <div className="min-h-full bg-[#FAF7F2] p-4 md:p-6" dir="rtl">
            <div className="mx-auto w-full max-w-5xl">
                <div className="overflow-visible rounded-xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center gap-4 border-b border-[#E7E0D6] bg-[#F6F3EC] px-6 py-5">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#CDEEE5] text-[#0F766E]">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="23"
                                height="23"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                        </span>
                        <div>
                            <h3 className="text-xl font-extrabold text-[#1C1917]">
                                تعديل فاتورة شراء
                            </h3>
                            <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                تعديل بيانات الفاتورة والتصنيفات
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-7 p-5 md:p-7">
                        <style>{`
                            .purchase-datepicker-popper {
                                z-index: 9999 !important;
                                direction: rtl;
                            }
                            .purchase-datepicker-calendar {
                                background: #FFFFFF !important;
                                border: 1px solid #DAD2C7 !important;
                                border-radius: 12px !important;
                                color: #1C1917 !important;
                                font-family: Cairo, sans-serif;
                                direction: rtl;
                                overflow: hidden;
                                box-shadow: 0 8px 24px rgba(0,0,0,0.12);
                            }
                            .purchase-datepicker-calendar .react-datepicker__header {
                                background: #F6F3EC !important;
                                border-bottom: 1px solid #E7E0D6 !important;
                            }
                            .purchase-datepicker-calendar .react-datepicker__current-month,
                            .purchase-datepicker-calendar .react-datepicker__day-name {
                                color: #1C1917 !important;
                                font-weight: 800;
                            }
                            .purchase-datepicker-calendar .react-datepicker__day,
                            .purchase-datepicker-calendar .react-datepicker__time-name {
                                color: #57534E !important;
                                font-weight: 600;
                            }
                            .purchase-datepicker-calendar .react-datepicker__day:hover {
                                background: #F6F3EC !important;
                                border-radius: 7px;
                            }
                            .purchase-datepicker-calendar .react-datepicker__day--selected,
                            .purchase-datepicker-calendar .react-datepicker__day--keyboard-selected {
                                background: #0F766E !important;
                                color: #FFFFFF !important;
                                border-radius: 7px;
                            }
                            .purchase-datepicker-calendar .react-datepicker__day--outside-month {
                                color: #A8A29E !important;
                            }
                            .purchase-datepicker-calendar .react-datepicker__navigation-icon::before {
                                border-color: #57534E !important;
                            }
                            .purchase-datepicker-calendar .react-datepicker__triangle {
                                display: none;
                            }
                            .purchase-datepicker-calendar .react-datepicker__month-container {
                                float: none;
                            }
                            .purchase-datepicker-popper .react-datepicker__close-icon::after {
                                background: #0F766E;
                            }
                        `}</style>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                    رقم الفاتورة
                                </label>
                                <input
                                    type="text"
                                    value={invoiceNo}
                                    onChange={event => {
                                        setInvoiceNo(event.target.value)
                                        setErrors([])
                                    }}
                                    className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3.5 text-base font-bold text-[#1C1917] outline-none transition placeholder:text-[#78716C] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                    required
                                />
                                {invoiceNoError && (
                                    <p className="mt-2 text-sm font-bold text-red-600">
                                        {invoiceNoError}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                    تاريخ الفاتورة
                                </label>
                                <DatePicker
                                    selected={invoiceDate ? parseISO(invoiceDate) : null}
                                    onChange={(date: Date | null) => {
                                        setInvoiceDate(date ? format(date, "yyyy-MM-dd") : "")
                                        setErrors([])
                                    }}
                                    locale="ar"
                                    calendarStartDay={6}
                                    dateFormat="dd/MM/yyyy"
                                    placeholderText="يوم/شهر/سنة"
                                    popperPlacement="bottom-start"
                                    popperClassName="purchase-datepicker-popper"
                                    calendarClassName="purchase-datepicker-calendar"
                                    wrapperClassName="w-full"
                                    portalId="purchase-datepicker-portal"
                                    showPopperArrow={false}
                                    className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3.5 text-right text-base font-bold text-[#1C1917] outline-none transition placeholder:text-[#78716C] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                    required
                                />
                                {invoiceDateError && (
                                    <p className="mt-2 text-sm font-bold text-red-600">
                                        {invoiceDateError}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="mb-3 flex items-center justify-between">
                                <label className="text-base font-extrabold text-[#1C1917]">
                                    التصنيفات
                                </label>
                                <span className="rounded-md bg-[#F6F3EC] px-3 py-1 text-sm font-bold text-[#78716C]">
                                    {items.length} أصناف
                                </span>
                            </div>

                            {itemsError && (
                                <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                                    {itemsError}
                                </p>
                            )}

                            <div className="overflow-visible rounded-lg border border-[#DAD2C7]">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[750px] text-center">
                                        <thead className="bg-[#F6F3EC]">
                                            <tr>
                                                <th className="px-4 py-4 text-sm font-extrabold text-[#1C1917]">
                                                    التصنيف
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold text-[#1C1917]">
                                                    الكمية
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold text-[#1C1917]">
                                                    السعر
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold text-[#1C1917]">
                                                    الإجمالي
                                                </th>
                                                <th className="px-4 py-4 text-sm font-extrabold text-[#1C1917]">
                                                    حذف
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#E7E0D6]">
                                            {items.map((item, index) => {
                                                const categoryError = errors.find(
                                                    error => error.path === `items[${index}].categoryCode`
                                                )?.msg

                                                const quantityError = errors.find(
                                                    error => error.path === `items[${index}].quantity`
                                                )?.msg

                                                const priceError = errors.find(
                                                    error => error.path === `items[${index}].price`
                                                )?.msg

                                                return (
                                                    <tr
                                                        key={index}
                                                        className="transition-colors hover:bg-[#FAF7F2]"
                                                    >
                                                        <td className="relative overflow-visible px-3 py-4">
                                                            <SearchableDropdown
                                                                options={categories}
                                                                value={item.categoryCode}
                                                                onChange={value =>
                                                                    updateItemField(index, "categoryCode", value)
                                                                }
                                                                placeholder="ابحث بالكود أو الاسم واختر التصنيف"
                                                                error={categoryError}
                                                                autoFocus={focusCategoryIndex === index}
                                                            />
                                                        </td>

                                                        <td className="px-3 py-4">
                                                            <input
                                                                type="number"
                                                                value={item.quantity}
                                                                onChange={event =>
                                                                    updateItemField(index, "quantity", event.target.value)
                                                                }
                                                                onWheel={event => event.currentTarget.blur()}
                                                                min="1"
                                                                step="1"
                                                                inputMode="numeric"
                                                                placeholder="الكمية"
                                                                className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-sm font-bold text-[#1C1917] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {quantityError && (
                                                                <p className="mt-2 text-xs font-bold text-red-600">
                                                                    {quantityError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="px-3 py-4">
                                                            <input
                                                                type="number"
                                                                value={item.price}
                                                                onChange={event =>
                                                                    updateItemField(index, "price", event.target.value)
                                                                }
                                                                onWheel={event => event.currentTarget.blur()}
                                                                min="0"
                                                                step="any"
                                                                inputMode="decimal"
                                                                placeholder="السعر"
                                                                className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-sm font-bold text-[#1C1917] outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {priceError && (
                                                                <p className="mt-2 text-xs font-bold text-red-600">
                                                                    {priceError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="px-3 py-4 text-sm font-extrabold text-[#0F766E]">
                                                            {((Number(item.quantity) || 0) * (Number(item.price) || 0)).toFixed(2)}
                                                        </td>

                                                        <td className="px-3 py-4">
                                                            <button
                                                                type="button"
                                                                tabIndex={-1}
                                                                onClick={() => removeItem(index)}
                                                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-600 transition hover:bg-red-100"
                                                            >
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    width="18"
                                                                    height="18"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2"
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                >
                                                                    <line x1="18" y1="6" x2="6" y2="18" />
                                                                    <line x1="6" y1="6" x2="18" y2="18" />
                                                                </svg>
                                                            </button>
                                                        </td>
                                                    </tr>
                                                )
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <button
                                ref={addItemButtonRef}
                                type="button"
                                onClick={addItem}
                                onKeyDown={event => {
                                    if (event.key === "Tab" && !event.shiftKey) {
                                        event.preventDefault()
                                        addItemAndFocus()
                                    }
                                }}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg border border-[#0F766E]/30 bg-[#CDEEE5]/50 px-4 py-2.5 text-sm font-extrabold text-[#0F766E] transition hover:bg-[#CDEEE5] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
                            >
                                <span className="text-lg">+</span>
                                إضافة تصنيف
                            </button>
                        </div>

                        <div className="flex items-center justify-between gap-4 rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] p-5">
                            <span className="text-base font-extrabold text-[#1C1917]">
                                إجمالي الفاتورة
                            </span>
                            <strong className="text-xl font-extrabold text-[#0F766E]">
                                {total.toFixed(2)}
                            </strong>
                        </div>

                        <div className="flex flex-wrap justify-center gap-3 border-t border-[#E7E0D6] pt-6">
                            <button
                                type="submit"
                                disabled={loading}
                                className="inline-flex min-w-[170px] cursor-pointer items-center justify-center rounded-lg bg-[#0F766E] px-7 py-3.5 text-base font-extrabold text-white shadow-sm transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? (
                                    <span className="flex items-center gap-2">
                                        <svg
                                            className="h-5 w-5 animate-spin"
                                            viewBox="0 0 24 24"
                                        >
                                            <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                                fill="none"
                                            />
                                            <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                                            />
                                        </svg>
                                        جاري الحفظ...
                                    </span>
                                ) : (
                                    "حفظ التعديلات"
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                disabled={loading}
                                className="min-w-[130px] cursor-pointer rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-7 py-3.5 text-base font-extrabold text-[#57534E] transition hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                العودة
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
