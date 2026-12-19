
import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { format } from "date-fns"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import Loader from "../../shared/loading"
import { SearchableDropdown } from "../../shared/SearchableDropdown"

type Option = {
    _id: string
    name: string
}

type ReportFormItem = {
    id?: number
    reportNo: string
    companyId: string
    deviceId: string
    maintenanceStatusId: string
    outsideWarrantyAmount: string
}

export function EditWorkerReport() {
    const navigate = useNavigate()
    const { workerId: workerIdParam, reportDate: reportDateParam } = useParams()

    const workerId = Number(workerIdParam)
    const reportDate = reportDateParam || ""

    const dateParts = reportDate.split("-").map(Number)
    const parsedReportDate =
        dateParts.length === 3
            ? new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
            : new Date(NaN)

    const isValidReportDate =
        /^\d{4}-\d{2}-\d{2}$/.test(reportDate) &&
        Number.isFinite(parsedReportDate.getTime()) &&
        parsedReportDate.getFullYear() === dateParts[0] &&
        parsedReportDate.getMonth() === dateParts[1] - 1 &&
        parsedReportDate.getDate() === dateParts[2]

    const formattedReportDate = isValidReportDate
        ? format(parsedReportDate, "dd/MM/yyyy")
        : ""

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
        if (
            !Number.isInteger(workerId) ||
            workerId <= 0 ||
            !isValidReportDate
        ) {
            showError("بيانات العامل أو تاريخ البلاغات غير صحيحة")
            navigate("/worker-reports")
            return
        }

        let cancelled = false

        const loadData = async () => {
            try {
                const [companiesResult, pricesResult, dayResult] = await Promise.all([
                    window.electron.companies.getAllCompanies(1, 1000),
                    window.electron.workerMaintenancePrices.getAll(workerId),
                    window.electron.workerReports.getDay(workerId, reportDate)
                ])

                if (!pricesResult.success) {
                    showError(pricesResult.message || "فشل تحميل أسعار العامل")
                    navigate(-1)
                    return
                }

                if (!dayResult.success) {
                    showError(dayResult.message || "فشل تحميل بلاغات اليوم")
                    navigate(-1)
                    return
                }

                const day = dayResult.data

                if (day.isSettled) {
                    showError("تمت تصفية هذا اليوم نهائيًا ولا يمكن تعديله")
                    navigate(-1)
                    return
                }

                const prices = pricesResult.data ?? []
                const currentPrices = prices.filter(price => price.isCurrent)

                const existingCompanyIds = new Set(
                    day.reports.map(report => String(report.companyId))
                )

                const allowedCompanyIds = new Set([
                    ...currentPrices.map(price => String(price.companyId)),
                    ...existingCompanyIds
                ])

                if (!companiesResult.success) {
                    showError(companiesResult.message || "فشل تحميل الشركات")
                    navigate(-1)
                    return
                }

                const companyOptions = companiesResult.data
                    .filter(company => allowedCompanyIds.has(String(company.id)))
                    .map(company => ({
                        _id: String(company.id),
                        name: company.name
                    }))

                const devicesMap: Record<string, Option[]> = {}
                const statusesMap: Record<string, Option[]> = {}

                await Promise.all(
                    day.reports.map(async report => {
                        const companyId = String(report.companyId)
                        const deviceId = String(report.deviceId)
                        const statusKey = `${companyId}-${deviceId}`

                        if (!devicesMap[companyId]) {
                            const devicesResult =
                                await window.electron.companyDevices.getCompanyDevices(
                                    report.companyId
                                )

                            if (!devicesResult.success) {
                                throw new Error(
                                    devicesResult.message || "فشل تحميل أجهزة الشركة"
                                )
                            }

                            const allowedDeviceIds = new Set([
                                ...currentPrices
                                    .filter(price => String(price.companyId) === companyId)
                                    .map(price => String(price.deviceId)),
                                deviceId
                            ])

                            devicesMap[companyId] = (devicesResult.data ?? [])
                                .filter(
                                    device =>
                                        (device.isAssigned || String(device.id) === deviceId) &&
                                        allowedDeviceIds.has(String(device.id))
                                )
                                .map(device => ({
                                    _id: String(device.id),
                                    name: device.name
                                }))
                        }

                        if (!statusesMap[statusKey]) {
                            const statusesResult =
                                await window.electron.companyDeviceMaintenanceStatuses.getAll(
                                    report.companyId,
                                    report.deviceId
                                )

                            if (!statusesResult.success) {
                                throw new Error(
                                    statusesResult.message || "فشل تحميل حالات الصيانة"
                                )
                            }

                            const allowedStatusIds = new Set([
                                ...currentPrices
                                    .filter(
                                        price =>
                                            String(price.companyId) === companyId &&
                                            String(price.deviceId) === deviceId
                                    )
                                    .map(price => String(price.maintenanceStatusId)),
                                String(report.maintenanceStatusId)
                            ])

                            statusesMap[statusKey] = (statusesResult.data ?? [])
                                .filter(
                                    status =>
                                        (status.isAssigned ||
                                            String(status.id) === String(report.maintenanceStatusId)) &&
                                        allowedStatusIds.has(String(status.id))
                                )
                                .map(status => ({
                                    _id: String(status.id),
                                    name: status.name
                                }))
                        }
                    })
                )

                if (cancelled) return

                setWorkerPrices(prices)
                setCompanies(companyOptions)
                setDevices(devicesMap)
                setMaintenanceStatuses(statusesMap)

                setItems(
                    day.reports.map(report => ({
                        id: report.id,
                        reportNo: report.reportNo,
                        companyId: String(report.companyId),
                        deviceId: String(report.deviceId),
                        maintenanceStatusId: String(report.maintenanceStatusId),
                        outsideWarrantyAmount: String(report.outsideWarrantyAmount)
                    }))
                )
            } catch (error) {
                if (!cancelled) {
                    showError(
                        error instanceof Error
                            ? error.message
                            : "فشل تحميل بيانات البلاغات"
                    )
                    navigate(-1)
                }
            } finally {
                if (!cancelled) {
                    setDataLoading(false)
                }
            }
        }

        loadData()

        return () => {
            cancelled = true
        }
    }, [workerId, reportDate, navigate])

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
                    ...(item.id ? { id: item.id } : {}),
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
                showSuccess("تم تعديل بلاغات اليوم بنجاح")
                navigate(-1)
            } else {
                if (result.errors?.length) {
                    setErrors(result.errors)
                } else {
                    showError(result.message || "فشل تعديل البلاغات")
                }
            }
        } catch {
            showError("فشل تعديل البلاغات")
        } finally {
            setLoading(false)
        }
    }

    if (dataLoading) {
        return <Loader force contained />
    }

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
                                <path d="M12 20h9" />
                                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
                            </svg>
                        </span>

                        <div>
                            <h3 className="text-lg font-extrabold text-[#1C1917]">
                                تعديل أوردرات اليوم
                            </h3>
                            <p className="text-sm font-semibold text-[#78716C]">
                                تعديل بلاغات العامل المسجلة بتاريخ {formattedReportDate}
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="p-6 space-y-6">
                        <div className="max-w-md">
                            <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                تاريخ البلاغات
                            </label>
                            <div className="w-full rounded-lg border border-[#DAD2C7] bg-[#F6F3EC] px-4 py-3 text-base font-bold text-[#57534E]">
                                {formattedReportDate}
                            </div>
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
                                                        key={item.id ?? `new-${index}`}
                                                        className="transition-colors hover:bg-[#FAF7F2]"
                                                    >
                                                        <td className="px-3 py-3">
                                                            <input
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
                                {loading ? "جاري الحفظ..." : "حفظ التعديلات"}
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
