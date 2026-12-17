
import { useState, useEffect, useRef } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import { Save, Wrench, ArrowRight, LoaderCircle } from "lucide-react"

export function EditMaintenanceStatus() {
    const { id } = useParams<{ id: string }>()
    const [name, setName] = useState("")
    const [errors, setErrors] = useState<FieldError[]>([])
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(true)
    const navigate = useNavigate()
    const nameRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        const fetchStatus = async () => {
            const statusId = Number(id)

            if (!Number.isInteger(statusId) || statusId <= 0) {
                showError("رقم حالة الصيانة غير صحيح")
                navigate("/maintenance-statuses")
                return
            }

            try {
                const result = await window.electron.maintenanceStatuses.get(statusId)

                if (result.success && result.data) {
                    setName(result.data.name)
                } else {
                    showError(result.message || "تعذر تحميل حالة الصيانة")
                    navigate("/maintenance-statuses")
                }
            } catch {
                showError("حدث خطأ أثناء تحميل حالة الصيانة")
                navigate("/maintenance-statuses")
            } finally {
                setFetching(false)
            }
        }

        fetchStatus()
    }, [id, navigate])

    useEffect(() => {
        if (!fetching) {
            nameRef.current?.focus()
        }
    }, [fetching])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const trimmedName = name.trim()
        const validationErrors: FieldError[] = []

        if (!trimmedName) {
            validationErrors.push({
                type: "field",
                value: trimmedName,
                msg: "اسم حالة الصيانة مطلوب",
                path: "name",
                location: "body"
            })
        }

        if (validationErrors.length) {
            setErrors(validationErrors)
            return
        }

        const statusId = Number(id)

        if (!Number.isInteger(statusId) || statusId <= 0) {
            showError("رقم حالة الصيانة غير صحيح")
            return
        }

        setLoading(true)
        setErrors([])

        try {
            const result = await window.electron.maintenanceStatuses.update(
                statusId,
                trimmedName
            )

            if (result.success) {
                await showSuccess("تم تعديل حالة الصيانة بنجاح")
                navigate("/maintenance-statuses")
            } else {
                if (result.errors?.length) {
                    setErrors(result.errors)
                } else {
                    showError(result.message || "حدث خطأ أثناء تعديل حالة الصيانة")
                }
            }
        } catch {
            showError("حدث خطأ أثناء تعديل حالة الصيانة")
        } finally {
            setLoading(false)
        }
    }

    const nameError = errors.find((e) => e.path === "name")?.msg

    if (fetching) {
        return (
            <div
                className="flex min-h-full items-center justify-center bg-[#FAF7F2]"
                dir="rtl"
            >
                <LoaderCircle size={35} className="animate-spin text-[#0F766E]" />
            </div>
        )
    }

    return (
        <div
            className="min-h-full flex items-center justify-center bg-[#FAF7F2] p-5"
            dir="rtl"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="w-full max-w-xl">
                <div className="overflow-hidden rounded-2xl border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center gap-4 border-b border-[#EAE5DC] px-6 py-5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#CDEEE5] text-[#0F766E]">
                            <Wrench size={25} strokeWidth={2.5} />
                        </div>

                        <div>
                            <h3 className="text-xl font-extrabold text-[#1C1917]">
                                تعديل حالة الصيانة
                            </h3>
                            <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                قم بتعديل اسم حالة الصيانة
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6 p-6">
                        <div>
                            <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                اسم حالة الصيانة
                            </label>

                            <input
                                ref={nameRef}
                                type="text"
                                value={name}
                                disabled={loading}
                                onChange={(e) => {
                                    setName(e.target.value)
                                    if (errors.length) setErrors([])
                                }}
                                placeholder="أدخل اسم حالة الصيانة"
                                className={`w-full rounded-xl border bg-[#FAF7F2] px-4 py-3.5 text-base font-bold text-[#1C1917] outline-none transition-all placeholder:text-right placeholder:font-bold placeholder:text-[#A8A29E] disabled:opacity-60 ${
                                    nameError
                                        ? "border-red-400 focus:border-red-500"
                                        : "border-[#DAD2C7] hover:border-[#B8ADA0] focus:border-[#0F766E] focus:bg-white"
                                }`}
                            />

                            {nameError && (
                                <p className="mt-2 text-sm font-bold text-red-600">
                                    {nameError}
                                </p>
                            )}
                        </div>

                        <div className="flex flex-wrap justify-center gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="flex min-w-[170px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-6 py-3.5 text-base font-extrabold text-white shadow-sm transition-all hover:bg-[#115E59] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <LoaderCircle size={19} className="animate-spin" />
                                        جاري الحفظ...
                                    </>
                                ) : (
                                    <>
                                        <Save size={20} strokeWidth={2.5} />
                                        حفظ التعديلات
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate("/maintenance-statuses")}
                                disabled={loading}
                                className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DAD2C7] bg-[#F6F3EC] px-6 py-3.5 text-base font-extrabold text-[#57534E] transition-all hover:bg-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <ArrowRight size={19} />
                                العودة
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    )
}
