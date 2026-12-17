
import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import {
    ArrowRight,
    Building2,
    Check,
    LoaderCircle,
    Save,
    Wrench
} from "lucide-react"

export function CompanyDeviceMaintenanceStatuses() {
    const { companyId, deviceId } = useParams()
    const navigate = useNavigate()

    const [companyName, setCompanyName] = useState("")
    const [deviceName, setDeviceName] = useState("")
    const [statuses, setStatuses] = useState<CompanyDeviceMaintenanceStatus[]>([])
    const [selectedIds, setSelectedIds] = useState<number[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        const loadData = async () => {
            const parsedCompanyId = Number(companyId)
            const parsedDeviceId = Number(deviceId)

            if (
                !Number.isInteger(parsedCompanyId) ||
                parsedCompanyId <= 0 ||
                !Number.isInteger(parsedDeviceId) ||
                parsedDeviceId <= 0
            ) {
                showError("بيانات الشركة أو الجهاز غير صحيحة")
                navigate("/companies")
                return
            }

            try {
                const [companyResult, deviceResult, statusesResult] =
                    await Promise.all([
                        window.electron.companies.getCompany(parsedCompanyId),
                        window.electron.devices.getDevice(parsedDeviceId),
                        window.electron.companyDeviceMaintenanceStatuses.getAll(
                            parsedCompanyId,
                            parsedDeviceId
                        )
                    ])

                if (!companyResult.success || !companyResult.data) {
                    showError(companyResult.message || "تعذر تحميل بيانات الشركة")
                    return
                }

                if (!deviceResult.success || !deviceResult.data) {
                    showError(deviceResult.message || "تعذر تحميل بيانات الجهاز")
                    return
                }

                if (!statusesResult.success) {
                    showError(
                        statusesResult.message ||
                        "حدث خطأ أثناء تحميل حالات الصيانة"
                    )
                    return
                }

                const loadedStatuses = statusesResult.data ?? []

                setCompanyName(companyResult.data.name)
                setDeviceName(deviceResult.data.name)
                setStatuses(loadedStatuses)
                setSelectedIds(
                    loadedStatuses
                        .filter(status => status.isAssigned)
                        .map(status => status.id)
                )
            } catch {
                showError("حدث خطأ أثناء تحميل البيانات")
            } finally {
                setLoading(false)
            }
        }

        loadData()
    }, [companyId, deviceId, navigate])

    const toggleStatus = (statusId: number) => {
        setSelectedIds(current =>
            current.includes(statusId)
                ? current.filter(id => id !== statusId)
                : [...current, statusId]
        )
    }

    const handleSave = async () => {
        const parsedCompanyId = Number(companyId)
        const parsedDeviceId = Number(deviceId)

        setSaving(true)

        try {
            const result =
                await window.electron.companyDeviceMaintenanceStatuses.update(
                    parsedCompanyId,
                    parsedDeviceId,
                    selectedIds
                )

            if (result.success) {
                await showSuccess("تم حفظ حالات الصيانة بنجاح")
                navigate(-1)
            } else {
                showError(result.message || "حدث خطأ أثناء حفظ حالات الصيانة")
            }
        } catch {
            showError("حدث خطأ أثناء حفظ حالات الصيانة")
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div
                className="flex min-h-full items-center justify-center bg-[#FAF7F2]"
                dir="rtl"
            >
                <LoaderCircle
                    size={38}
                    className="animate-spin text-[#0F766E]"
                />
            </div>
        )
    }

    return (
        <div
            className="min-h-full bg-[#FAF7F2] p-5"
            dir="rtl"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="mx-auto w-full max-w-3xl">
                <div className="overflow-hidden rounded-2xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center gap-4 border-b border-[#EAE5DC] px-6 py-5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#CDEEE5] text-[#0F766E]">
                            <Wrench size={25} strokeWidth={2.5} />
                        </div>

                        <div>
                            <h3 className="text-xl font-extrabold text-[#1C1917]">
                                حالات صيانة الجهاز
                            </h3>
                            <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                اختر حالات الصيانة المتاحة لهذا الجهاز داخل الشركة
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-b border-[#EAE5DC] bg-[#FAF7F2] p-5 sm:grid-cols-2">
                        <div className="flex items-center gap-3 rounded-xl border border-[#DAD2C7] bg-white p-4">
                            <Building2 size={21} className="text-[#0F766E]" />
                            <div>
                                <p className="text-xs font-bold text-[#78716C]">
                                    الشركة
                                </p>
                                <p className="mt-1 text-base font-extrabold text-[#1C1917]">
                                    {companyName}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-3 rounded-xl border border-[#DAD2C7] bg-white p-4">
                            <Wrench size={21} className="text-[#0F766E]" />
                            <div>
                                <p className="text-xs font-bold text-[#78716C]">
                                    الجهاز
                                </p>
                                <p className="mt-1 text-base font-extrabold text-[#1C1917]">
                                    {deviceName}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="p-6">
                        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h4 className="text-lg font-extrabold text-[#1C1917]">
                                    قائمة حالات الصيانة
                                </h4>
                                <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                    حدد الحالات التي تريد إتاحتها لهذا الجهاز
                                </p>
                            </div>

                            <span className="rounded-lg bg-[#CDEEE5] px-3 py-2 text-sm font-extrabold text-[#0F766E]">
                                المحدد: {selectedIds.length}
                            </span>
                        </div>

                        {statuses.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DAD2C7] bg-[#FAF7F2] px-4 py-12 text-center">
                                <Wrench
                                    size={34}
                                    className="mx-auto text-[#A8A29E]"
                                />
                                <p className="mt-3 text-base font-extrabold text-[#57534E]">
                                    لا توجد حالات صيانة
                                </p>
                                <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                    أضف حالات الصيانة أولاً ثم ارجع لاختيارها
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {statuses.map(status => {
                                    const isSelected = selectedIds.includes(status.id)

                                    return (
                                        <button
                                            key={status.id}
                                            type="button"
                                            disabled={saving}
                                            onClick={() => toggleStatus(status.id)}
                                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-right transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
                                                isSelected
                                                    ? "border-[#0F766E] bg-[#F0FAF7]"
                                                    : "border-[#DAD2C7] bg-white hover:border-[#B8ADA0] hover:bg-[#FAF7F2]"
                                            }`}
                                        >
                                            <span className="text-base font-extrabold text-[#1C1917]">
                                                {status.name}
                                            </span>

                                            <span
                                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border ${
                                                    isSelected
                                                        ? "border-[#0F766E] bg-[#0F766E] text-white"
                                                        : "border-[#C8C0B5] bg-white text-transparent"
                                                }`}
                                            >
                                                <Check size={16} strokeWidth={3} />
                                            </span>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        <div className="mt-7 flex flex-wrap justify-center gap-3 border-t border-[#EAE5DC] pt-6">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={saving || loading}
                                className="flex min-w-[170px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-6 py-3.5 text-base font-extrabold text-white shadow-sm transition-all hover:bg-[#115E59] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <LoaderCircle size={19} className="animate-spin" />
                                        جاري الحفظ...
                                    </>
                                ) : (
                                    <>
                                        <Save size={19} />
                                        حفظ التعديلات
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                disabled={saving}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3.5 text-base font-extrabold text-[#57534E] transition-all hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ArrowRight size={19} />
                                العودة
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
