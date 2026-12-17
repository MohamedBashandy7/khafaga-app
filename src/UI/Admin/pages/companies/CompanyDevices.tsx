
import { useState, useEffect } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import {
    Monitor,
    ArrowRight,
    LoaderCircle,
    Save,
    CheckCircle2,
    Wrench
} from "lucide-react"

export function CompanyDevices() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()

    const companyId = Number(id)

    const [companyName, setCompanyName] = useState("")
    const [devices, setDevices] = useState<CompanyDevice[]>([])
    const [selectedDevices, setSelectedDevices] = useState<number[]>([])
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        let mounted = true

        const fetchData = async () => {
            if (!Number.isInteger(companyId) || companyId <= 0) {
                showError("رقم الشركة غير صحيح")
                navigate("/companies", { replace: true })
                return
            }

            setLoading(true)

            try {
                const companyResult =
                    await window.electron.companies.getCompany(companyId)

                if (!mounted) return

                if (!companyResult.success || !companyResult.data) {
                    showError(
                        companyResult.message || "تعذر تحميل بيانات الشركة"
                    )
                    return
                }

                setCompanyName(companyResult.data.name)

                const devicesResult =
                    await window.electron.companyDevices.getCompanyDevices(
                        companyId
                    )

                if (!mounted) return

                if (!devicesResult.success) {
                    showError(
                        devicesResult.message || "تعذر تحميل أجهزة الشركة"
                    )
                    return
                }

                setDevices(devicesResult.data)

                setSelectedDevices(
                    devicesResult.data
                        .filter(device => device.isAssigned)
                        .map(device => device.id)
                )
            } catch (error) {
                if (mounted) {
                    showError(
                        error instanceof Error
                            ? error.message
                            : "حدث خطأ أثناء تحميل بيانات الشركة والأجهزة"
                    )
                }
            } finally {
                if (mounted) {
                    setLoading(false)
                }
            }
        }

        fetchData()

        return () => {
            mounted = false
        }
    }, [companyId, navigate])

    const handleToggleDevice = (deviceId: number) => {
        setSelectedDevices(current =>
            current.includes(deviceId)
                ? current.filter(id => id !== deviceId)
                : [...current, deviceId]
        )
    }

    const handleSave = async () => {
        setSaving(true)

        try {
            const result =
                await window.electron.companyDevices.updateCompanyDevices(
                    companyId,
                    selectedDevices
                )

            if (result.success) {
                setDevices(current =>
                    current.map(device => ({
                        ...device,
                        isAssigned: selectedDevices.includes(device.id)
                    }))
                )

                await showSuccess("تم تحديث أجهزة الشركة بنجاح")
            } else {
                showError(result.message || "حدث خطأ أثناء حفظ التغييرات")
            }
        } catch {
            showError("حدث خطأ أثناء حفظ أجهزة الشركة")
        } finally {
            setSaving(false)
        }
    }

    const assignedCount = selectedDevices.length

    return (
        <div
            className="min-h-full bg-[#FAF7F2] p-5"
            dir="rtl"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="mx-auto w-full max-w-4xl">
                <div className="overflow-hidden rounded-2xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAE5DC] px-6 py-5">
                        <div className="flex items-center gap-4">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#CDEEE5] text-[#0F766E]">
                                <Monitor size={25} strokeWidth={2.5} />
                            </div>

                            <div>
                                <h3 className="text-xl font-extrabold text-[#1C1917]">
                                    أجهزة الشركة
                                </h3>
                                <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                    {companyName || "جاري تحميل الشركة..."}
                                </p>
                            </div>
                        </div>

                        {!loading && (
                            <div className="rounded-lg bg-[#E8F5F2] px-4 py-2 text-sm font-extrabold text-[#0F766E]">
                                الأجهزة المرتبطة: {assignedCount.toLocaleString("en-US")}
                            </div>
                        )}
                    </div>

                    <div className="space-y-5 p-6">
                        {loading ? (
                            <div className="flex min-h-[250px] flex-col items-center justify-center gap-3">
                                <LoaderCircle
                                    size={36}
                                    className="animate-spin text-[#0F766E]"
                                />
                                <p className="text-base font-bold text-[#78716C]">
                                    جاري تحميل الأجهزة...
                                </p>
                            </div>
                        ) : devices.length === 0 ? (
                            <div className="flex min-h-[250px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#DAD2C7] bg-[#FAF7F2]">
                                <Monitor size={42} className="text-[#A8A29E]" />
                                <p className="text-base font-extrabold text-[#57534E]">
                                    لا توجد أجهزة مضافة إلى النظام
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h4 className="text-base font-extrabold text-[#1C1917]">
                                            الأجهزة المتاحة
                                        </h4>
                                        <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                            حدد الأجهزة التي تريد ربطها بهذه الشركة
                                        </p>
                                    </div>

                                    <span className="text-sm font-bold text-[#78716C]">
                                        {devices.length.toLocaleString("en-US")} جهاز
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {devices.map(device => {
                                        const isSelected = selectedDevices.includes(device.id)

                                        return (
                                            <div
                                                key={device.id}
                                                className={`rounded-xl border p-4 transition-all ${
                                                    isSelected
                                                        ? "border-[#0F766E] bg-[#E8F5F2]"
                                                        : "border-[#DAD2C7] bg-[#FAF7F2] hover:border-[#B8ADA0]"
                                                }`}
                                            >
                                                <label className="flex cursor-pointer items-center gap-3">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        disabled={saving}
                                                        onChange={() => handleToggleDevice(device.id)}
                                                        className="h-5 w-5 cursor-pointer accent-[#0F766E]"
                                                    />

                                                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${
                                                        isSelected
                                                            ? "bg-[#CDEEE5] text-[#0F766E]"
                                                            : "bg-[#EDE8DF] text-[#78716C]"
                                                    }`}>
                                                        <Monitor size={22} />
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-base font-extrabold text-[#1C1917]">
                                                            {device.name}
                                                        </p>
                                                    </div>

                                                    {isSelected && (
                                                        <CheckCircle2
                                                            size={20}
                                                            className="shrink-0 text-[#0F766E]"
                                                        />
                                                    )}
                                                </label>

                                                {isSelected && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            navigate(
                                                                `/companies/${companyId}/devices/${device.id}/maintenance-statuses`
                                                            )
                                                        }
                                                        disabled={saving}
                                                        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#B8DED5] bg-white px-3 py-2.5 text-sm font-extrabold text-[#0F766E] transition-all hover:border-[#0F766E] hover:bg-[#F0FAF7] disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        <Wrench size={17} />
                                                        حالات الصيانة
                                                    </button>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>
                            </>
                        )}

                        <div className="flex flex-wrap justify-center gap-3 border-t border-[#EAE5DC] pt-5">
                            <button
                                type="button"
                                onClick={handleSave}
                                disabled={loading || saving || devices.length === 0}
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
                                        حفظ التغييرات
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/companies")}
                                disabled={saving}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3.5 text-base font-extrabold text-[#57534E] transition-all hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ArrowRight size={19} />
                                العودة للشركات
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
