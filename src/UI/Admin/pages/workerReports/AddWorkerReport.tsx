
import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import DatePicker, { registerLocale } from "react-datepicker"
import { format, parseISO } from "date-fns"
import { ar } from "date-fns/locale"
import "react-datepicker/dist/react-datepicker.css"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import Loader from "../../shared/loading"
import { SearchableDropdown } from "../../shared/SearchableDropdown"

registerLocale("ar", ar)

type Option = {
    _id: string
    name: string
}

type ReportFormItem = {
    reportNo: string
    companyId: string
    deviceId: string
    maintenanceStatusId: string
    outsideWarrantyAmount: string
}

export function AddWorkerReport() {
    const navigate = useNavigate()
    const { workerId: workerIdParam } = useParams()
    const workerId = Number(workerIdParam)

    const reportNoRef = useRef<HTMLInputElement>(null)

    const [reportDate, setReportDate] = useState("")
    const [items, setItems] = useState<ReportFormItem[]>([])
    const [companies, setCompanies] = useState<Option[]>([])
    const [devices, setDevices] = useState<Record<string, Option[]>>({})
    const [maintenanceStatuses, setMaintenanceStatuses] = useState<Record<string, Option[]>>({})
    const [workerPrices, setWorkerPrices] = useState<WorkerMaintenancePrice[]>([])
    const [errors, setErrors] = useState<FieldError[]>([])
    const [loading, setLoading] = useState(false)
    const [dataLoading, setDataLoading] = useState(true)

    const currentWorkerPrices = workerPrices.filter(price => price.isCurrent)

    useEffect(() => {
        if (!Number.isInteger(workerId) || workerId <= 0) {
            showError("بيانات العامل غير صحيحة")
            navigate("/worker-reports")
            return
        }

        ;(async () => {
            try {
                const [companiesResult, pricesResult] = await Promise.all([
                    window.electron.companies.getAllCompanies(1, 1000),
                    window.electron.workerMaintenancePrices.getAll(workerId)
                ])

                if (!pricesResult.success) {
                    showError(pricesResult.message || "فشل تحميل أسعار العامل")
                    return
                }

                const prices = pricesResult.data ?? []
                setWorkerPrices(prices)

                const currentPrices = prices.filter(price => price.isCurrent)
                const allowedCompanyIds = new Set(
                    currentPrices.map(price => String(price.companyId))
                )

                if (companiesResult.success) {
                    setCompanies(
                        companiesResult.data
                            .filter(company => allowedCompanyIds.has(String(company.id)))
                            .map(company => ({
                                _id: String(company.id),
                                name: company.name
                            }))
                    )
                } else {
                    showError(companiesResult.message || "فشل تحميل الشركات")
                }
            } catch {
                showError("فشل تحميل بيانات العامل")
            } finally {
                setDataLoading(false)
            }
        })()
    }, [workerId, navigate])

    useEffect(() => {
        if (!dataLoading) {
            reportNoRef.current?.focus()
        }
    }, [dataLoading])

    const createEmptyItem = (): ReportFormItem => ({
        reportNo: "",
        companyId: "",
        deviceId: "",
        maintenanceStatusId: "",
        outsideWarrantyAmount: ""
    })

    const addItem = () => {
        setItems(prev => [...prev, createEmptyItem()])
        setErrors([])
    }

    const removeItem = (index: number) => {
        setItems(prev => prev.filter((_, i) => i !== index))
        setErrors([])
    }

    const updateItemField = (
        index: number,
        field: keyof ReportFormItem,
        value: string
    ) => {
        setItems(prev =>
            prev.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          [field]: value,
                          ...(field === "companyId"
                              ? {
                                    deviceId: "",
                                    maintenanceStatusId: ""
                                }
                              : {}),
                          ...(field === "deviceId"
                              ? {
                                    maintenanceStatusId: ""
                                }
                              : {})
                      }
                    : item
            )
        )
        setErrors([])
    }

    const loadDevices = async (companyId: string) => {
        if (!companyId || devices[companyId]) return

        try {
            const result = await window.electron.companyDevices.getCompanyDevices(
                Number(companyId)
            )

            if (result.success) {
                const allowedDeviceIds = new Set(
                    currentWorkerPrices
                        .filter(price => String(price.companyId) === companyId)
                        .map(price => String(price.deviceId))
                )

                setDevices(prev => ({
                    ...prev,
                    [companyId]: (result.data ?? [])
                        .filter(
                            device =>
                                device.isAssigned &&
                                allowedDeviceIds.has(String(device.id))
                        )
                        .map(device => ({
                            _id: String(device.id),
                            name: device.name
                        }))
                }))
            } else {
                showError(result.message || "فشل تحميل أجهزة الشركة")
            }
        } catch {
            showError("فشل تحميل أجهزة الشركة")
        }
    }

    const loadMaintenanceStatuses = async (
        companyId: string,
        deviceId: string
    ) => {
        const key = `${companyId}-${deviceId}`

        if (!companyId || !deviceId || maintenanceStatuses[key]) return

        try {
            const result =
                await window.electron.companyDeviceMaintenanceStatuses.getAll(
                    Number(companyId),
                    Number(deviceId)
                )

            if (result.success) {
                const allowedStatusIds = new Set(
                    currentWorkerPrices
                        .filter(
                            price =>
                                String(price.companyId) === companyId &&
                                String(price.deviceId) === deviceId
                        )
                        .map(price => String(price.maintenanceStatusId))
                )

                setMaintenanceStatuses(prev => ({
                    ...prev,
                    [key]: (result.data ?? [])
                        .filter(
                            status =>
                                status.isAssigned &&
                                allowedStatusIds.has(String(status.id))
                        )
                        .map(status => ({
                            _id: String(status.id),
                            name: status.name
                        }))
                }))
            } else {
                showError(result.message || "فشل تحميل حالات الصيانة")
            }
        } catch {
            showError("فشل تحميل حالات الصيانة")
        }
    }

    const handleCompanyChange = async (index: number, companyId: string) => {
        updateItemField(index, "companyId", companyId)

        if (companyId) {
            await loadDevices(companyId)
        }
    }

    const handleDeviceChange = async (
        index: number,
        deviceId: string
    ) => {
        const item = items[index]

        updateItemField(index, "deviceId", deviceId)

        if (item?.companyId && deviceId) {
            await loadMaintenanceStatuses(item.companyId, deviceId)
        }
    }

    const totalOutsideWarranty = items.reduce(
        (sum, item) => sum + (Number(item.outsideWarrantyAmount) || 0),
        0
    )

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const newErrors: FieldError[] = []

        if (!reportDate) {
            newErrors.push({
                type: "field",
                value: reportDate,
                msg: "تاريخ البلاغات مطلوب",
                path: "reportDate",
                location: "body"
            })
        }

        if (items.length === 0) {
            newErrors.push({
                type: "field",
                value: "",
                msg: "يجب إضافة بلاغ واحد على الأقل",
                path: "items",
                location: "body"
            })
        } else {
            items.forEach((item, index) => {
                const outsideWarrantyAmount =
                    item.outsideWarrantyAmount.trim() === ""
                        ? 0
                        : Number(item.outsideWarrantyAmount)

                if (!item.reportNo.trim()) {
                    newErrors.push({
                        type: "field",
                        value: item.reportNo,
                        msg: `رقم البلاغ مطلوب في الصف ${index + 1}`,
                        path: `items[${index}].reportNo`,
                        location: "body"
                    })
                }

                if (!item.companyId) {
                    newErrors.push({
                        type: "field",
                        value: item.companyId,
                        msg: `يجب اختيار الشركة في الصف ${index + 1}`,
                        path: `items[${index}].companyId`,
                        location: "body"
                    })
                }

                if (!item.deviceId) {
                    newErrors.push({
                        type: "field",
                        value: item.deviceId,
                        msg: `يجب اختيار الجهاز في الصف ${index + 1}`,
                        path: `items[${index}].deviceId`,
                        location: "body"
                    })
                }

                if (!item.maintenanceStatusId) {
                    newErrors.push({
                        type: "field",
                        value: item.maintenanceStatusId,
                        msg: `يجب اختيار حالة الصيانة في الصف ${index + 1}`,
                        path: `items[${index}].maintenanceStatusId`,
                        location: "body"
                    })
                }

                if (
                    item.outsideWarrantyAmount.trim() !== "" &&
                    (!Number.isFinite(outsideWarrantyAmount) ||
                        outsideWarrantyAmount < 0)
                ) {
                    newErrors.push({
                        type: "field",
                        value: item.outsideWarrantyAmount,
                        msg: `مبلغ خارج الضمان في الصف ${index + 1} غير صحيح`,
                        path: `items[${index}].outsideWarrantyAmount`,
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
            const result = await window.electron.workerReports.saveDay({
                workerId,
                reportDate,
                reports: items.map(item => ({
                    reportNo: item.reportNo.trim(),
                    companyId: Number(item.companyId),
                    deviceId: Number(item.deviceId),
                    maintenanceStatusId: Number(item.maintenanceStatusId),
                    outsideWarrantyAmount:
                        item.outsideWarrantyAmount.trim() === ""
                            ? 0
                            : Number(item.outsideWarrantyAmount)
                }))
            })

            if (result.success) {
                showSuccess("تم تسجيل البلاغات بنجاح")
                navigate(-1)
            } else {
                if (result.errors?.length) {
                    setErrors(result.errors)
                } else {
                    showError(result.message || "فشل تسجيل البلاغات")
                }
            }
        } catch {
            showError("فشل تسجيل البلاغات")
        } finally {
            setLoading(false)
        }
    }

    if (dataLoading) {
        return <Loader force contained />
    }

    const reportDateError = errors.find(
        error => error.path === "reportDate"
    )?.msg

    const itemsError = errors.find(
        error => error.path === "items"
    )?.msg

    return (
        <div
            className="min-h-full flex items-center justify-center p-4"
            dir="rtl"
            style={{ fontFamily: "Cairo, sans-serif" }}
        >
            <div className="w-full max-w-7xl">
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
                                <path d="M12 5v14" />
                                <path d="M5 12h14" />
                                <rect x="3" y="3" width="18" height="18" rx="2" />
                            </svg>
                        </span>
                        <div>
                            <h3 className="text-lg font-extrabold text-[#1C1917]">
                                إضافة أوردرات جديدة
                            </h3>
                            <p className="text-sm font-semibold text-[#78716C]">
                                تسجيل بلاغات العامل اليومية
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        <style>{`
                            .worker-report-datepicker-popper {
                                z-index: 9999 !important;
                                direction: rtl;
                            }
                            .worker-report-datepicker-calendar {
                                background: #FFFFFF !important;
                                border: 1px solid #DAD2C7 !important;
                                border-radius: 10px !important;
                                color: #1C1917 !important;
                                font-family: Cairo, sans-serif !important;
                                direction: rtl;
                                overflow: hidden;
                                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
                            }
                            .worker-report-datepicker-calendar .react-datepicker__header {
                                background: #F6F3EC !important;
                                border-bottom: 1px solid #DAD2C7 !important;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__current-month,
                            .worker-report-datepicker-calendar .react-datepicker__day-name,
                            .worker-report-datepicker-calendar .react-datepicker__day,
                            .worker-report-datepicker-calendar .react-datepicker__time-name {
                                color: #1C1917 !important;
                                font-weight: 600;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__day:hover {
                                background: #F6F3EC !important;
                                border-radius: 7px;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__day--selected,
                            .worker-report-datepicker-calendar .react-datepicker__day--keyboard-selected {
                                background: #0F766E !important;
                                color: #FFFFFF !important;
                                border-radius: 7px;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__day--outside-month {
                                color: #A8A29E !important;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__navigation-icon::before {
                                border-color: #57534E !important;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__triangle {
                                display: none;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__month-container {
                                float: none;
                            }
                            .worker-report-datepicker-calendar .react-datepicker__day--today {
                                font-weight: 900;
                                color: #0F766E !important;
                            }
                        `}</style>

                        <div className="max-w-md">
                            <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                تاريخ البلاغات
                            </label>
                            <DatePicker
                                selected={reportDate ? parseISO(reportDate) : null}
                                onChange={(date: Date | null) => {
                                    setReportDate(
                                        date ? format(date, "yyyy-MM-dd") : ""
                                    )
                                    setErrors([])
                                }}
                                locale="ar"
                                calendarStartDay={6}
                                dateFormat="dd/MM/yyyy"
                                placeholderText="اختر يوم البلاغات"
                                popperPlacement="bottom-start"
                                popperClassName="worker-report-datepicker-popper"
                                calendarClassName="worker-report-datepicker-calendar"
                                wrapperClassName="w-full"
                                portalId="worker-report-datepicker-portal"
                                showPopperArrow={false}
                                className="w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 py-3 text-base font-bold text-[#1C1917] placeholder:text-[#78716C] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                required
                            />
                            {reportDateError && (
                                <p className="mt-2 text-sm font-bold text-red-600">
                                    {reportDateError}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="mb-3 block text-base font-extrabold text-[#1C1917]">
                                البلاغات
                            </label>

                            {itemsError && (
                                <p className="mb-3 text-sm font-bold text-red-600">
                                    {itemsError}
                                </p>
                            )}

                            <div className="overflow-visible rounded-lg border border-[#DAD2C7]">
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[1100px] text-center text-[#1C1917]">
                                        <thead className="bg-[#F6F3EC]">
                                            <tr>
                                                <th className="px-3 py-4 text-base font-extrabold">رقم البلاغ</th>
                                                <th className="px-3 py-4 text-base font-extrabold">الشركة</th>
                                                <th className="px-3 py-4 text-base font-extrabold">الجهاز</th>
                                                <th className="px-3 py-4 text-base font-extrabold">حالة الصيانة</th>
                                                <th className="px-3 py-4 text-base font-extrabold">مبلغ خارج الضمان (اختياري)</th>
                                                <th className="px-3 py-4 text-base font-extrabold"></th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#E7E0D6]">
                                            {items.map((item, index) => {
                                                const reportNoError = errors.find(
                                                    error => error.path === `items[${index}].reportNo`
                                                )?.msg

                                                const companyError = errors.find(
                                                    error => error.path === `items[${index}].companyId`
                                                )?.msg

                                                const deviceError = errors.find(
                                                    error => error.path === `items[${index}].deviceId`
                                                )?.msg

                                                const statusError = errors.find(
                                                    error => error.path === `items[${index}].maintenanceStatusId`
                                                )?.msg

                                                const amountError = errors.find(
                                                    error => error.path === `items[${index}].outsideWarrantyAmount`
                                                )?.msg

                                                const statusKey = `${item.companyId}-${item.deviceId}`

                                                return (
                                                    <tr
                                                        key={index}
                                                        className="transition-colors hover:bg-[#FAF7F2]"
                                                    >
                                                        <td className="px-3 py-3">
                                                            <input
                                                                ref={index === 0 ? reportNoRef : undefined}
                                                                type="text"
                                                                value={item.reportNo}
                                                                onChange={event =>
                                                                    updateItemField(index, "reportNo", event.target.value)
                                                                }
                                                                placeholder="رقم البلاغ"
                                                                className="w-full min-w-32 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-base font-bold text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {reportNoError && (
                                                                <p className="mt-2 text-sm font-bold text-red-600">
                                                                    {reportNoError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="relative overflow-visible px-3 py-3">
                                                            <SearchableDropdown
                                                                options={companies}
                                                                value={item.companyId}
                                                                onChange={value =>
                                                                    handleCompanyChange(index, value)
                                                                }
                                                                placeholder="اختر الشركة"
                                                                error={companyError}
                                                            />
                                                        </td>

                                                        <td className="relative overflow-visible px-3 py-3">
                                                            <SearchableDropdown
                                                                options={devices[item.companyId] || []}
                                                                value={item.deviceId}
                                                                onChange={value =>
                                                                    handleDeviceChange(index, value)
                                                                }
                                                                placeholder={
                                                                    item.companyId
                                                                        ? "اختر الجهاز"
                                                                        : "اختر الشركة أولاً"
                                                                }
                                                                error={deviceError}
                                                            />
                                                        </td>

                                                        <td className="relative overflow-visible px-3 py-3">
                                                            <SearchableDropdown
                                                                options={maintenanceStatuses[statusKey] || []}
                                                                value={item.maintenanceStatusId}
                                                                onChange={value =>
                                                                    updateItemField(index, "maintenanceStatusId", value)
                                                                }
                                                                placeholder={
                                                                    item.deviceId
                                                                        ? "اختر حالة الصيانة"
                                                                        : "اختر الجهاز أولاً"
                                                                }
                                                                error={statusError}
                                                            />
                                                        </td>

                                                        <td className="px-3 py-3">
                                                            <input
                                                                type="number"
                                                                value={item.outsideWarrantyAmount}
                                                                onChange={event =>
                                                                    updateItemField(
                                                                        index,
                                                                        "outsideWarrantyAmount",
                                                                        event.target.value
                                                                    )
                                                                }
                                                                onWheel={event => event.currentTarget.blur()}
                                                                min="0"
                                                                step="any"
                                                                inputMode="decimal"
                                                                placeholder="المبلغ (اختياري)"
                                                                className="w-full min-w-36 rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-3 py-2.5 text-center text-base font-bold text-[#1C1917] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                                                            />
                                                            {amountError && (
                                                                <p className="mt-2 text-sm font-bold text-red-600">
                                                                    {amountError}
                                                                </p>
                                                            )}
                                                        </td>

                                                        <td className="px-3 py-3">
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
                                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#CDEEE5] px-4 py-2.5 text-sm font-extrabold text-[#0F766E] transition hover:bg-[#B8E5D9]"
                            >
                                <span className="text-lg">+</span>
                                إضافة بلاغ
                            </button>
                        </div>

                        <div className="flex justify-between items-center rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] p-4">
                            <span className="text-base font-extrabold text-[#1C1917]">
                                إجمالي المبالغ خارج الضمان
                            </span>
                            <strong className="text-lg font-extrabold text-[#0F766E]">
                                {totalOutsideWarranty.toFixed(2)}
                            </strong>
                        </div>

                        <div className="flex justify-center gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="cursor-pointer min-w-40 rounded-lg bg-[#0F766E] px-6 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-[#0B625B] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? "جاري الحفظ..." : "حفظ البلاغات"}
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
