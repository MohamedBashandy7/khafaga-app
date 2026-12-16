import { useState, useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { showError, showSuccess } from "../../../../services/sweetAlert"
import { Plus, Users, ArrowRight, LoaderCircle } from "lucide-react"

export function AddNewWorker() {
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [errors, setErrors] = useState<FieldError[]>([])
    const [loading, setLoading] = useState(false)
    const navigate = useNavigate()
    const nameRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        nameRef.current?.focus()
    }, [])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        const trimmedName = name.trim()
        const trimmedPhone = phone.trim()
        const validationErrors: FieldError[] = []

        if (!trimmedName) {
            validationErrors.push({
                type: "field",
                value: trimmedName,
                msg: "اسم العامل مطلوب",
                path: "name",
                location: "body"
            })
        }

        if (!/^[0-9+\-\s()]{7,20}$/.test(trimmedPhone)) {
            validationErrors.push({
                type: "field",
                value: trimmedPhone,
                msg: "رقم الهاتف يجب أن يكون من 7 إلى 20 خانة",
                path: "phone",
                location: "body"
            })
        }

        if (validationErrors.length) {
            setErrors(validationErrors)
            return
        }

        setLoading(true)
        setErrors([])

        try {
            const result = await window.electron.workers.createWorker(
                trimmedName,
                trimmedPhone
            )

            if (result.success) {
                await showSuccess("تم إضافة العامل بنجاح")
                navigate("/workers")
            } else {
                if (result.errors?.length) {
                    setErrors(result.errors)
                } else {
                    showError(result.message || "حدث خطأ أثناء إضافة العامل")
                }
            }
        } catch {
            showError("حدث خطأ أثناء إضافة العامل")
        } finally {
            setLoading(false)
        }
    }

    const nameError = errors.find((e) => e.path === "name")?.msg
    const phoneError = errors.find((e) => e.path === "phone")?.msg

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
                            <Users size={25} strokeWidth={2.5} />
                        </div>

                        <div>
                            <h3 className="text-xl font-extrabold text-[#1C1917]">
                                عامل جديد
                            </h3>
                            <p className="mt-1 text-sm font-semibold text-[#78716C]">
                                أضف عاملًا جديدًا إلى النظام
                            </p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6 p-6">
                        <div>
                            <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                اسم العامل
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
                                placeholder="أدخل اسم العامل"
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

                        <div>
                            <label className="mb-2 block text-base font-extrabold text-[#1C1917]">
                                رقم الهاتف
                            </label>

                            <input
                                type="tel"
                                inputMode="tel"
                                value={phone}
                                disabled={loading}
                                onChange={(e) => {
                                    setPhone(e.target.value)
                                    if (errors.length) setErrors([])
                                }}
                                placeholder="أدخل رقم الهاتف"
                                className={`w-full rounded-xl border bg-[#FAF7F2] px-4 py-3.5 text-base font-bold text-[#1C1917] outline-none transition-all placeholder:text-right placeholder:font-bold placeholder:text-[#A8A29E] disabled:opacity-60 ${
                                    phoneError
                                        ? "border-red-400 focus:border-red-500"
                                        : "border-[#DAD2C7] hover:border-[#B8ADA0] focus:border-[#0F766E] focus:bg-white"
                                }`}
                            />

                            {phoneError && (
                                <p className="mt-2 text-sm font-bold text-red-600">
                                    {phoneError}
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
                                        جاري الإضافة...
                                    </>
                                ) : (
                                    <>
                                        <Plus size={20} strokeWidth={2.5} />
                                        إضافة العامل
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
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