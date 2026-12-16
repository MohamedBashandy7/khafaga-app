
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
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

export function AddInvoicePurchase() {
    const navigate = useNavigate()
    const invoiceNoRef = useRef<HTMLInputElement>(null)

    const [invoiceNo, setInvoiceNo] = useState("")
    const [invoiceDate, setInvoiceDate] = useState("")
    const [items, setItems] = useState<InvoiceFormItem[]>([])
    const [categories, setCategories] = useState<CategoryOption[]>([])
    const [errors, setErrors] = useState<FieldError[]>([])
    const [loading, setLoading] = useState(false)
    const [dataLoading, setDataLoading] = useState(true)
    const [focusCategoryIndex, setFocusCategoryIndex] = useState<number | null>(null)

    useEffect(() => {
        ;(async () => {
            try {
                const result = await window.electron.categories.getAllCategories(1, 1000)

                if (result.success) {
                    setCategories(
                        result.data.map(category => ({
                            _id: category.code,
                            name: `${category.code} - ${category.name}`
                        }))
                    )
                } else {
                    showError(result.message || "فشل جلب التصنيفات")
                }
            } catch {
                showError("فشل جلب التصنيفات من قاعدة البيانات")
            } finally {
                setDataLoading(false)
            }
        })()
    }, [])

    useEffect(() => {
        if (!dataLoading) {
            invoiceNoRef.current?.focus()
        }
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
        (sum, item) => sum + Number(item.quantity) * (Number(item.price) || 0),
        0
    )

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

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

        setLoading(true)
        setErrors([])

        try {
            const submitItems: InvoicePurchaseSubmitItem[] = items.map(item => ({
                categoryCode: item.categoryCode,
                quantity: Number(item.quantity),
                price: Number(item.price)
            }))

            const result = await window.electron.invoicesPurchase.create(
                invoiceNo.trim(),
                invoiceDate,
                submitItems
            )

            if (result.success) {
                showSuccess("تم إنشاء الفاتورة بنجاح")
                navigate("/invoices/purchase")
            } else {
                if (result.errors?.length) {
                    setErrors(result.errors)
                } else {
                    showError(result.message || "فشل إنشاء الفاتورة")
                }
            }
        } catch {
            showError("فشل إنشاء الفاتورة")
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
        <div
            className="min-h-full flex items-center justify-center p-4"
            dir="rtl"
            style={{ fontFamily: "Cairo, sans-serif" }}
        >
            <div className="w-full max-w-4xl">
                <div className="overflow-hidden rounded-xl bg-white border border-[#DAD2C7] shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="border-b border-[#DAD2C7] bg-[#F6F3EC] px-6 py-4 flex items-center gap-3">
                        <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#CDEEE5] text-[#0F766E]">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="22"
                                height="22"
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
                        </span>
                        <div>
                            <h3 className="text-lg font-extrabold text-[#1C1917]">
                                فاتورة شراء جديدة
                            </h3>
                            <p className="text-sm font-semibold text-[#78716C]">
                                إنشاء فاتورة شراء
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        <style>{`
                            .purchase-datepicker-popper {
                                z-index: 9999 !important;
                                direction: rtl;
                            }
                            .purchase-datepicker-calendar {
                                background: #FFFFFF !important;
                                border: 1px solid #DAD2C7 !important;
                                border-radius: 10px !important;
                                color: #1C1917 !important;
                                font-family: Cairo, sans-serif !important;
                                direction: rtl;
                                overflow: hidden;
                                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
                            }
                            .purchase-datepicker-calendar .react-datepicker__header {
                                background: #F6F3EC !important;
                                border-bottom: 1px solid #DAD2C7 !important;
                            }
                            .purchase-datepicker-calendar .react-datepicker__current-month,
                            .purchase-datepicker-calendar .react-datepicker__day-name,
                            .purchase-datepicker-calendar .react-datepicker__day,
                            .purchase-datepicker-calendar .react-datepicker__time-name {
                                color: #1C1917 !important;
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
                            .purchase-datepicker-calendar .react-datepicker__day--today {
                                font-weight: 900;
                                color: #0F766E !important;
                            }
                        `}</style>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                    رقم الفاتورة
                                </label>
                                <input
                                    ref={invoiceNoRef}
                                    type="text"
                                    value={invoiceNo}
                                    onChange={event => {
                                        setInvoiceNo(event.target.value)
                                        setErrors([])
                                    }}
                                    placeholder="أدخل رقم الفاتورة"
                                    className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] placeholder:text-[#78716C] placeholder:font-bold outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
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
                                    className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] placeholder:text-[#78716C] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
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
                            <label className="mb-3 block text-base font-extrabold text-[#1C1917]">
                                التصنيفات
                            </label>

                            {itemsError && (
                                <p className="mb-3 text-sm font-bold text-red-600">
                                    {itemsError}
                                </p>
                            )}

                            <div className="overflow-visible rounded-lg border border-[#DAD2C7]">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[650px] text-center text-[#1C1917]">
                                        <thead className="bg-[#F6F3EC]">
                                            <tr>
                                                <th className="px-4 py-4 text-base font-extrabold">التصنيف</th>
                                                <th className="px-4 py-4 text-base font-extrabold">الكمية</th>
                                                <th className="px-4 py-4 text-base font-extrabold">السعر</th>
                                                <th className="px-4 py-4 text-base font-extrabold">الإجمالي</th>
                                                <th className="px-4 py-4 text-base font-extrabold"></th>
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
                                                        <td className="px-4 py-3 overflow-visible relative">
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

                                                        <td className="px-4 py-3">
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
                                                                className="w-full min-w-24 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-base font-bold text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {quantityError && (
                                                                <p className="mt-2 text-sm font-bold text-red-600">
                                                                    {quantityError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="px-4 py-3">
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
                                                                className="w-full min-w-24 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-base font-bold text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {priceError && (
                                                                <p className="mt-2 text-sm font-bold text-red-600">
                                                                    {priceError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="px-4 py-3 text-base font-extrabold text-[#0F766E]">
                                                            {(Number(item.quantity) * (Number(item.price) || 0)).toFixed(2)}
                                                        </td>

                                                        <td className="px-4 py-3">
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
                                type="button"
                                onClick={addItem}
                                onKeyDown={event => {
                                    if (event.key === "Tab" && !event.shiftKey) {
                                        event.preventDefault()
                                        addItemAndFocus()
                                    }
                                }}
                                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#CDEEE5] px-4 py-2.5 text-sm font-extrabold text-[#0F766E] transition hover:bg-[#B8E5D9]"
                            >
                                <span className="text-lg">+</span>
                                إضافة تصنيف
                            </button>
                        </div>

                        <div className="flex justify-between items-center rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] p-4">
                            <span className="text-base font-extrabold text-[#1C1917]">
                                إجمالي الفاتورة
                            </span>
                            <strong className="text-lg font-extrabold text-[#0F766E]">
                                {total.toFixed(2)}
                            </strong>
                        </div>

                        <div className="flex justify-center gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="cursor-pointer min-w-40 rounded-lg bg-[#0F766E] px-6 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0B625B] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? "جاري الحفظ..." : "حفظ الفاتورة"}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                disabled={loading}
                                className="cursor-pointer min-w-32 rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3 text-base font-extrabold text-[#57534E] transition hover:bg-[#EDE8DE] disabled:cursor-not-allowed disabled:opacity-50"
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
