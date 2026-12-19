
import { useDeferredValue, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import { showError, showSuccess } from "../../../../services/sweetAlert"

export function WorkerMaintenancePrices() {
    const { workerId: workerIdParam } = useParams()
    const workerId = Number(workerIdParam)

    const [worker, setWorker] = useState<AppWorker | null>(null)
    const [companies, setCompanies] = useState<Company[]>([])
    const [devices, setDevices] = useState<CompanyDevice[]>([])
    const [statuses, setStatuses] = useState<CompanyDeviceMaintenanceStatus[]>([])
    const [prices, setPrices] = useState<WorkerMaintenancePrice[]>([])

    const [companyId, setCompanyId] = useState("")
    const [deviceId, setDeviceId] = useState("")
    const [statusId, setStatusId] = useState("")
    const [price, setPrice] = useState("")

    const [editingPrice, setEditingPrice] = useState<WorkerMaintenancePrice | null>(null)
    const [editPrice, setEditPrice] = useState("")

    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)
    const [loadingDevices, setLoadingDevices] = useState(false)
    const [loadingStatuses, setLoadingStatuses] = useState(false)

    const [search, setSearch] = useState("")
    const deferredSearch = useDeferredValue(search)
    const [activeTab, setActiveTab] = useState<"current" | "previous">("current")

    const selectedPrice = useMemo(() => {
        return prices.find(item =>
            item.companyId === Number(companyId) &&
            item.deviceId === Number(deviceId) &&
            item.maintenanceStatusId === Number(statusId) &&
            item.isCurrent
        )
    }, [prices, companyId, deviceId, statusId])

    const currentCount = useMemo(
        () => prices.reduce((count, item) => count + Number(item.isCurrent), 0),
        [prices]
    )

    const previousCount = prices.length - currentCount

    const groupedPrices = useMemo(() => {
        const term = deferredSearch.trim().toLowerCase()

        const groups = new Map<number, {
            companyName: string
            prices: WorkerMaintenancePrice[]
        }>()

        for (const item of prices) {
            const matchesTab = activeTab === "current"
                ? item.isCurrent
                : !item.isCurrent

            if (!matchesTab) continue

            if (term) {
                const matchesSearch =
                    item.companyName.toLowerCase().includes(term) ||
                    item.deviceName.toLowerCase().includes(term) ||
                    item.maintenanceStatusName.toLowerCase().includes(term) ||
                    String(item.price).includes(term)

                if (!matchesSearch) continue
            }

            let group = groups.get(item.companyId)

            if (!group) {
                group = {
                    companyName: item.companyName,
                    prices: []
                }

                groups.set(item.companyId, group)
            }

            group.prices.push(item)
        }

        return Array.from(groups.entries()).map(([id, group]) => ({
            id,
            ...group
        }))
    }, [prices, deferredSearch, activeTab])

    async function loadInitialData() {
        setLoading(true)

        try {
            if (!Number.isInteger(workerId) || workerId <= 0) {
                throw new Error("معرف العامل غير صحيح")
            }

            const [workerResult, companiesResult] = await Promise.all([
                window.electron.workers.getWorker(workerId),
                window.electron.companies.getAllCompanies(1, 1000)
            ])

            if (!workerResult.success || !workerResult.data) {
                throw new Error(workerResult.message || "تعذر تحميل بيانات العامل")
            }

            if (!companiesResult.success) {
                throw new Error(companiesResult.message || "تعذر تحميل الشركات")
            }

            setWorker(workerResult.data)
            setCompanies(companiesResult.data || [])
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء تحميل البيانات")
        } finally {
            setLoading(false)
        }
    }

    async function loadPrices() {
        try {
            const result = await window.electron.workerMaintenancePrices.getAll(workerId)

            if (!result.success) {
                throw new Error(result.message || "تعذر تحميل أسعار العامل")
            }

            setPrices(result.data || [])
        } catch (error) {
            setPrices([])
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء تحميل الأسعار")
        }
    }

    async function loadDevices(id: number) {
        setLoadingDevices(true)
        setDevices([])
        setStatuses([])
        setDeviceId("")
        setStatusId("")
        setPrice("")

        try {
            const result = await window.electron.companyDevices.getCompanyDevices(id)

            if (!result.success) {
                throw new Error(result.message || "تعذر تحميل أجهزة الشركة")
            }

            setDevices((result.data || []).filter(item => item.isAssigned))
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء تحميل الأجهزة")
        } finally {
            setLoadingDevices(false)
        }
    }

    async function loadStatuses(company: number, device: number) {
        setLoadingStatuses(true)
        setStatuses([])
        setStatusId("")
        setPrice("")

        try {
            const result = await window.electron.companyDeviceMaintenanceStatuses.getAll(
                company,
                device
            )

            if (!result.success) {
                throw new Error(result.message || "تعذر تحميل حالات الصيانة")
            }

            setStatuses((result.data || []).filter(item => item.isAssigned))
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء تحميل حالات الصيانة")
        } finally {
            setLoadingStatuses(false)
        }
    }

    useEffect(() => {
        loadInitialData()
    }, [workerId])

    useEffect(() => {
        if (workerId > 0) {
            loadPrices()
        }
    }, [workerId])

    useEffect(() => {
        if (selectedPrice) {
            setPrice(String(selectedPrice.price))
        } else {
            setPrice("")
        }
    }, [selectedPrice])

    async function handleSave() {
        if (!companyId || !deviceId || !statusId) {
            showError("اختر الشركة والجهاز وحالة الصيانة")
            return
        }

        const numericPrice = Number(price)

        if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
            showError("أدخل سعرًا صحيحًا")
            return
        }

        setSaving(true)

        try {
            const result = await window.electron.workerMaintenancePrices.set(
                workerId,
                Number(companyId),
                Number(deviceId),
                Number(statusId),
                numericPrice
            )

            if (!result.success) {
                throw new Error(result.message || "تعذر حفظ السعر")
            }

            await loadPrices()

            await showSuccess(
                result.data?.unchanged ? "السعر لم يتغير" : "تم إضافة السعر بنجاح"
            )
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء إضافة السعر")
        } finally {
            setSaving(false)
        }
    }

    function openEdit(item: WorkerMaintenancePrice) {
        setEditingPrice(item)
        setEditPrice(String(item.price))
    }

    async function handleEditSave() {
        if (!editingPrice) return

        const numericPrice = Number(editPrice)

        if (!editPrice.trim() || !Number.isFinite(numericPrice) || numericPrice < 0) {
            showError("أدخل سعرًا صحيحًا")
            return
        }

        setSaving(true)

        try {
            const result = await window.electron.workerMaintenancePrices.set(
                workerId,
                editingPrice.companyId,
                editingPrice.deviceId,
                editingPrice.maintenanceStatusId,
                numericPrice
            )

            if (!result.success) {
                throw new Error(result.message || "تعذر تعديل السعر")
            }

            setEditingPrice(null)
            setEditPrice("")

            await loadPrices()

            await showSuccess(
                result.data?.unchanged ? "السعر لم يتغير" : "تم تعديل السعر بنجاح"
            )
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء تعديل السعر")
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(item: WorkerMaintenancePrice) {
        if (!window.confirm("هل تريد إنهاء السعر الحالي؟ سيظل محفوظًا في سجل الأسعار.")) {
            return
        }

        setSaving(true)

        try {
            const result = await window.electron.workerMaintenancePrices.deleteCurrent(
                workerId,
                item.companyId,
                item.deviceId,
                item.maintenanceStatusId
            )

            if (!result.success) {
                throw new Error(result.message || "تعذر إنهاء السعر")
            }

            await loadPrices()
            await showSuccess("تم إنهاء السعر الحالي")
        } catch (error) {
            showError(error instanceof Error ? error.message : "حدث خطأ أثناء إنهاء السعر")
        } finally {
            setSaving(false)
        }
    }

    const inputClass = "w-full rounded-lg border border-[#DAD2C7] bg-white px-4 py-3 text-right text-lg text-[#57534E] outline-none transition focus:border-[#0F766E] disabled:cursor-not-allowed disabled:bg-[#F6F3EC]"

    return (
        <div dir="rtl" className="space-y-6 p-6 text-base text-[#57534E]">
            <div>
                <h1 className="text-2xl font-bold text-[#1C1917]">أسعار العمال</h1>
                <p className="mt-2 text-base">
                    {worker ? `أسعار العامل: ${worker.name}` : "تحميل بيانات العامل..."}
                </p>
            </div>

            {loading ? (
                <div className="rounded-lg border border-[#DAD2C7] bg-white py-12 text-center text-base">
                    جاري تحميل البيانات...
                </div>
            ) : (
                <>
                    <section className="rounded-lg border border-[#DAD2C7] bg-white p-6 shadow-sm">
                        <h2 className="mb-5 text-lg font-bold text-[#1C1917]">
                            إضافة سعر جديد
                        </h2>

                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                            <div>
                                <label className="mb-2 block text-base font-semibold">الشركة</label>
                                <select
                                    className={inputClass}
                                    value={companyId}
                                    onChange={event => {
                                        const value = event.target.value
                                        setCompanyId(value)
                                        setDevices([])
                                        setStatuses([])
                                        setDeviceId("")
                                        setStatusId("")
                                        setPrice("")

                                        if (value) loadDevices(Number(value))
                                    }}
                                >
                                    <option value="">اختر الشركة</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-base font-semibold">الجهاز</label>
                                <select
                                    className={inputClass}
                                    value={deviceId}
                                    disabled={!companyId || loadingDevices}
                                    onChange={event => {
                                        const value = event.target.value
                                        setDeviceId(value)
                                        setStatuses([])
                                        setStatusId("")
                                        setPrice("")

                                        if (value) {
                                            loadStatuses(Number(companyId), Number(value))
                                        }
                                    }}
                                >
                                    <option value="">
                                        {loadingDevices ? "جاري التحميل..." : "اختر الجهاز"}
                                    </option>
                                    {devices.map(device => (
                                        <option key={device.id} value={device.id}>
                                            {device.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-base font-semibold">حالة الصيانة</label>
                                <select
                                    className={inputClass}
                                    value={statusId}
                                    disabled={!deviceId || loadingStatuses}
                                    onChange={event => setStatusId(event.target.value)}
                                >
                                    <option value="">
                                        {loadingStatuses ? "جاري التحميل..." : "اختر حالة الصيانة"}
                                    </option>
                                    {statuses.map(status => (
                                        <option key={status.id} value={status.id}>
                                            {status.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-base font-semibold">السعر</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    className={inputClass}
                                    placeholder="أدخل السعر"
                                    value={price}
                                    onChange={event => setPrice(event.target.value)}
                                    disabled={!statusId || Boolean(selectedPrice)}
                                />
                            </div>
                        </div>

                        {selectedPrice && (
                            <p className="mt-4 rounded-lg bg-[#F6F3EC] p-3 text-base">
                                يوجد سعر حالي لهذه التركيبة بقيمة{" "}
                                <strong>{selectedPrice.price}</strong> جنيه.
                                يمكنك تعديله من جدول الشركة بالأسفل.
                            </p>
                        )}

                        <div className="mt-5 flex justify-end">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || !statusId || Boolean(selectedPrice)}
                                className="rounded-lg bg-[#0F766E] px-8 py-3 text-base font-bold text-white transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? "جاري الحفظ..." : "حفظ السعر"}
                            </button>
                        </div>
                    </section>

                    <section className="space-y-5">
                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                            <div>
                                <h2 className="text-xl font-bold text-[#1C1917]">
                                    سجل أسعار العامل
                                </h2>
                            </div>

                            <input
                                type="text"
                                className={`${inputClass} md:w-[520px] md:max-w-none xl:w-[620px]`}
                                placeholder="ابحث بالشركة أو الجهاز أو الحالة أو السعر..."
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                            />
                        </div>

                        <div className="flex gap-2 overflow-x-auto border-b border-[#DAD2C7]">
                            <button
                                type="button"
                                onClick={() => setActiveTab("current")}
                                className={`shrink-0 border-b-2 px-6 py-3 text-base font-bold transition ${
                                    activeTab === "current"
                                        ? "border-[#0F766E] text-[#0F766E]"
                                        : "border-transparent text-[#78716C] hover:text-[#57534E]"
                                }`}
                            >
                                الأسعار الحالية ({currentCount})
                            </button>

                            <button
                                type="button"
                                onClick={() => setActiveTab("previous")}
                                className={`shrink-0 border-b-2 px-6 py-3 text-base font-bold transition ${
                                    activeTab === "previous"
                                        ? "border-[#0F766E] text-[#0F766E]"
                                        : "border-transparent text-[#78716C] hover:text-[#57534E]"
                                }`}
                            >
                                الأسعار السابقة ({previousCount})
                            </button>
                        </div>

                        {groupedPrices.length === 0 ? (
                            <div className="rounded-lg border border-[#DAD2C7] bg-white py-12 text-center text-base">
                                {deferredSearch.trim()
                                    ? "لا توجد نتائج مطابقة للبحث"
                                    : activeTab === "current"
                                        ? "لا توجد أسعار حالية مسجلة"
                                        : "لا توجد أسعار سابقة مسجلة"}
                            </div>
                        ) : (
                            groupedPrices.map(group => (
                                <div
                                    key={group.id}
                                    className="min-w-0 rounded-lg border border-[#DAD2C7] bg-white shadow-sm"
                                >
                                    <div className="rounded-t-lg border-b border-[#DAD2C7] bg-[#F6F3EC] px-5 py-4 text-center">
                                        <h3 className="text-lg font-bold text-[#1C1917]">
                                            {group.companyName}
                                        </h3>
                                    </div>

                                    <div className="w-full overflow-x-auto overscroll-x-contain">
                                        <table className={`w-full ${activeTab === "previous" ? "min-w-[1200px]" : "min-w-[1050px]"} table-fixed text-center text-base`}>
                                            <thead className="bg-white text-[#1C1917]">
                                                <tr>
                                                    <th className="w-[16%] whitespace-nowrap p-4 text-center align-middle">الجهاز</th>
                                                    <th className="w-[18%] whitespace-nowrap p-4 text-center align-middle">حالة الصيانة</th>
                                                    <th className="w-[12%] whitespace-nowrap p-4 text-center align-middle">السعر</th>
                                                    <th className="w-[20%] whitespace-nowrap p-4 text-center align-middle">بداية السريان</th>
                                                    {activeTab === "previous" && (
                                                        <th className="w-[18%] whitespace-nowrap p-4 text-center align-middle">نهاية السريان</th>
                                                    )}
                                                    <th className="w-[12%] whitespace-nowrap p-4 text-center align-middle">الحالة</th>
                                                    <th className="w-[20%] whitespace-nowrap p-4 text-center align-middle">الإجراءات</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {group.prices.map(item => (
                                                    <tr
                                                        key={item.id}
                                                        className="border-t border-[#DAD2C7]"
                                                    >
                                                        <td className="whitespace-nowrap p-4 text-center align-middle">{item.deviceName}</td>
                                                        <td className="whitespace-nowrap p-4 text-center align-middle">{item.maintenanceStatusName}</td>
                                                        <td className="whitespace-nowrap p-4 text-center align-middle font-bold">{item.price}</td>
                                                        <td className="whitespace-nowrap p-4 text-center align-middle">{item.effectiveFrom}</td>
                                                        {activeTab === "previous" && (
                                                            <td className="whitespace-nowrap p-4 text-center align-middle">{item.effectiveTo || "—"}</td>
                                                        )}
                                                        <td className="whitespace-nowrap p-4 text-center align-middle">
                                                            <span
                                                                className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${
                                                                    item.isCurrent
                                                                        ? "bg-[#CDEEE5] text-[#0F766E]"
                                                                        : "bg-[#F6F3EC] text-[#78716C]"
                                                                }`}
                                                            >
                                                                {item.isCurrent ? "حالي" : "سابق"}
                                                            </span>
                                                        </td>
                                                        <td className="whitespace-nowrap p-4 text-center align-middle">
                                                            {item.isCurrent ? (
                                                                <div className="flex items-center justify-center gap-2">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => openEdit(item)}
                                                                        disabled={saving}
                                                                        className="rounded-lg bg-[#CDEEE5] px-4 py-2 text-base font-bold text-[#0F766E] transition hover:bg-[#B5E5D8] disabled:opacity-50"
                                                                    >
                                                                        تعديل
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDelete(item)}
                                                                        disabled={saving}
                                                                        className="rounded-lg bg-red-50 px-4 py-2 text-base font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                                                                    >
                                                                        إنهاء
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <span className="text-base text-[#A8A29E]">—</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            ))
                        )}
                    </section>
                </>
            )}

            {editingPrice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-xl border border-[#DAD2C7] bg-white p-6 shadow-xl">
                        <div className="mb-5">
                            <h2 className="text-xl font-bold text-[#1C1917]">
                                تعديل سعر العامل
                            </h2>
                            <p className="mt-2 text-base text-[#78716C]">
                                {editingPrice.companyName} - {editingPrice.deviceName}
                            </p>
                            <p className="mt-1 text-base text-[#78716C]">
                                حالة الصيانة: {editingPrice.maintenanceStatusName}
                            </p>
                        </div>

                        <div className="mb-5 rounded-lg bg-[#F6F3EC] p-4">
                            <label className="mb-2 block text-base font-semibold">
                                السعر الحالي
                            </label>
                            <div className="text-lg font-bold text-[#57534E]">
                                {editingPrice.price} جنيه
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-base font-semibold">
                                السعر الجديد
                            </label>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                autoFocus
                                className={inputClass}
                                placeholder="أدخل السعر الجديد"
                                value={editPrice}
                                onChange={event => setEditPrice(event.target.value)}
                            />
                        </div>

                        <p className="mt-3 text-sm text-[#78716C]">
                            سيتم الاحتفاظ بالسعر القديم في سجل الأسعار وتطبيق السعر الجديد على البلاغات الجديدة.
                        </p>

                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={handleEditSave}
                                disabled={saving}
                                className="flex-1 rounded-lg bg-[#0F766E] px-5 py-3 text-base font-bold text-white transition hover:bg-[#115E59] disabled:opacity-50"
                            >
                                {saving ? "جاري الحفظ..." : "حفظ التعديل"}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setEditingPrice(null)
                                    setEditPrice("")
                                }}
                                disabled={saving}
                                className="rounded-lg bg-[#F6F3EC] px-5 py-3 text-base font-bold text-[#57534E] transition hover:bg-[#EDE7DC] disabled:opacity-50"
                            >
                                إلغاء
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default WorkerMaintenancePrices
