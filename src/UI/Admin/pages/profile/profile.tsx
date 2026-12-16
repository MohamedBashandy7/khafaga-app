
import { useEffect, useRef, useState } from "react"
import {
    UserRound,
    Mail,
    LockKeyhole,
    ShieldCheck,
    Save,
    LoaderCircle,
    KeyRound,
    UserCog,
    Eye,
    EyeOff,
    X
} from "lucide-react"
import { useInputDirection } from "../../../../Hooks/useInputDirection"

export default function Profile() {
    const [loading, setLoading] = useState(true)
    const [saving, setSaving] = useState(false)

    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")

    const [showCurrentPassword, setShowCurrentPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const nameRef = useInputDirection()
    const emailRef = useInputDirection()
    const currentPasswordRef = useInputDirection()
    const newPasswordRef = useInputDirection()
    const confirmPasswordRef = useInputDirection()

    const messageRef = useRef<HTMLDivElement>(null)

    const [message, setMessage] = useState("")
    const [messageType, setMessageType] = useState<"success" | "error">("success")

    useEffect(() => {
        const loadProfile = async () => {
            try {
                const user = await window.electron.auth.getCurrentUser()

                if (!user) {
                    setMessage("تعذر تحميل بيانات الحساب")
                    setMessageType("error")
                    return
                }

                setName(user.name)
                setEmail(user.email)
            } catch {
                setMessage("حدث خطأ أثناء تحميل بيانات الحساب")
                setMessageType("error")
            } finally {
                setLoading(false)
            }
        }

        loadProfile()
    }, [])

    useEffect(() => {
        if (message && messageType === "success") {
            messageRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            })
        }
    }, [message, messageType])

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        setMessage("")

        const trimmedName = name.trim()
        const trimmedEmail = email.trim()

        if (!trimmedName || !trimmedEmail) {
            setMessage("يرجى إدخال الاسم والبريد الإلكتروني")
            setMessageType("error")
            return
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

        if (!emailRegex.test(trimmedEmail)) {
            setMessage("يرجى إدخال بريد إلكتروني صحيح")
            setMessageType("error")
            return
        }

        if (currentPassword || newPassword || confirmPassword) {
            if (!currentPassword) {
                setMessage("يرجى إدخال كلمة المرور الحالية")
                setMessageType("error")
                return
            }

            if (!newPassword) {
                setMessage("يرجى إدخال كلمة المرور الجديدة")
                setMessageType("error")
                return
            }

            if (newPassword.length < 8) {
                setMessage("كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف")
                setMessageType("error")
                return
            }

            if (newPassword !== confirmPassword) {
                setMessage("كلمتا المرور الجديدتان غير متطابقتين")
                setMessageType("error")
                return
            }
        }

        setSaving(true)

        try {
            const result = await window.electron.auth.updateProfile({
                name: trimmedName,
                email: trimmedEmail,
                currentPassword,
                newPassword
            })

            if (!result.success) {
                setMessage(result.message || "تعذر تحديث بيانات الحساب")
                setMessageType("error")
                return
            }

            window.dispatchEvent(new Event("profile-updated"))

            setName(trimmedName)
            setEmail(trimmedEmail)
            setMessage("تم تحديث بيانات الحساب بنجاح")
            setMessageType("success")
            setCurrentPassword("")
            setNewPassword("")
            setConfirmPassword("")
            setShowCurrentPassword(false)
            setShowNewPassword(false)
            setShowConfirmPassword(false)
        } catch {
            setMessage("حدث خطأ أثناء حفظ بيانات الحساب")
            setMessageType("error")
        } finally {
            setSaving(false)
        }
    }

    if (loading) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center">
                <LoaderCircle size={34} className="animate-spin text-[#0F766E]" />
            </div>
        )
    }

    const inputClass = "h-12 w-full rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] px-4 text-base font-bold text-[#1C1917] outline-none transition placeholder:text-right placeholder:font-bold placeholder:text-[#78716C] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
    const labelClass = "mb-2 block text-sm font-extrabold text-[#292524]"
    const eyeButtonClass = "absolute left-4 top-1/2 -translate-y-1/2 text-[#78716C] transition hover:text-[#0F766E]"

    return (
        <div className="min-h-full bg-[#FAF7F2] p-4 md:p-6 lg:p-8" dir="rtl">
            <div className="mx-auto max-w-6xl">
                <div className="mb-7 flex items-center gap-4">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#CDEEE5] text-[#0F766E]">
                        <UserCog size={28} strokeWidth={2.3} />
                    </div>

                    <div>
                        <h1 className="text-2xl font-extrabold text-[#1C1917] md:text-3xl">
                            الملف الشخصي
                        </h1>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>
                    {message && (
                        <div
                            ref={messageRef}
                            className={`mb-5 flex w-full items-center justify-between gap-4 rounded-lg border px-5 py-4 text-base font-extrabold ${
                                messageType === "success"
                                    ? "border-[#A7DCCB] bg-[#E8F7F1] text-[#166534]"
                                    : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                            }`}
                        >
                            <span>{message}</span>

                            <button
                                type="button"
                                onClick={() => setMessage("")}
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition hover:bg-black/5"
                                aria-label="إغلاق الرسالة"
                            >
                                <X size={20} strokeWidth={2.5} />
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                        <div className="flex flex-col">
                            <section className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.05)]">
                                <div className="flex items-center gap-3 border-b border-[#E7E1D8] px-5 py-5 md:px-6">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#CDEEE5] text-[#0F766E]">
                                        <UserRound size={21} strokeWidth={2.4} />
                                    </div>

                                    <div>
                                        <h2 className="text-lg font-extrabold text-[#1C1917]">
                                            البيانات الأساسية
                                        </h2>
                                        <p className="mt-0.5 text-sm font-semibold text-[#78716C]">
                                            بيانات حسابك الشخصي
                                        </p>
                                    </div>
                                </div>

                                <div className="space-y-5 p-5 md:p-6">
                                    <div>
                                        <label className={labelClass}>
                                            الاسم بالكامل
                                        </label>

                                        <div className="relative">
                                            <UserRound
                                                size={19}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F766E]"
                                            />
                                            <input
                                                ref={nameRef}
                                                type="text"
                                                value={name}
                                                onChange={(e) => setName(e.target.value)}
                                                placeholder="أدخل الاسم بالكامل"
                                                autoComplete="name"
                                                className={`${inputClass} pr-12`}
                                            />
                                        </div>
                                    </div>

                                    <div>
                                        <label className={labelClass}>
                                            البريد الإلكتروني
                                        </label>

                                        <div className="relative">
                                            <Mail
                                                size={19}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F766E]"
                                            />
                                            <input
                                                ref={emailRef}
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                placeholder="أدخل البريد الإلكتروني"
                                                autoComplete="email"
                                                className={`${inputClass} pr-12`}
                                            />
                                        </div>
                                    </div>

                                    <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck size={19} className="shrink-0 text-[#0F766E]" />
                                            <span className="text-sm font-bold text-[#57534E]">
                                                بيانات الحساب يتم تحديثها مباشرة بعد الحفظ.
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div className="mt-5">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex h-13 w-full items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-7 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? (
                                        <LoaderCircle size={21} className="animate-spin" />
                                    ) : (
                                        <Save size={21} />
                                    )}

                                    {saving ? "جارٍ حفظ التعديلات..." : "حفظ التعديلات"}
                                </button>
                            </div>
                        </div>

                        <section className="overflow-hidden rounded-xl border border-[#DAD2C7] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.05)]">
                            <div className="flex items-center gap-3 border-b border-[#E7E1D8] px-5 py-5 md:px-6">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#CDEEE5] text-[#0F766E]">
                                    <LockKeyhole size={21} strokeWidth={2.4} />
                                </div>

                                <div>
                                    <h2 className="text-lg font-extrabold text-[#1C1917]">
                                        تغيير كلمة المرور
                                    </h2>
                                    <p className="mt-0.5 text-sm font-semibold text-[#78716C]">
                                        تحديث كلمة مرور الحساب
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-4 p-5 md:p-6">
                                <div>
                                    <label className={labelClass}>
                                        كلمة المرور الحالية
                                    </label>

                                    <div className="relative">
                                        <KeyRound
                                            size={19}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F766E]"
                                        />
                                        <input
                                            ref={currentPasswordRef}
                                            type={showCurrentPassword ? "text" : "password"}
                                            value={currentPassword}
                                            onChange={(e) => setCurrentPassword(e.target.value)}
                                            placeholder="أدخل كلمة المرور الحالية"
                                            autoComplete="current-password"
                                            className={`${inputClass} pr-12 pl-12`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowCurrentPassword((prev) => !prev)}
                                            className={eyeButtonClass}
                                            aria-label={showCurrentPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                        >
                                            {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        كلمة المرور الجديدة
                                    </label>

                                    <div className="relative">
                                        <LockKeyhole
                                            size={19}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F766E]"
                                        />
                                        <input
                                            ref={newPasswordRef}
                                            type={showNewPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="أدخل كلمة المرور الجديدة"
                                            autoComplete="new-password"
                                            className={`${inputClass} pr-12 pl-12`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowNewPassword((prev) => !prev)}
                                            className={eyeButtonClass}
                                            aria-label={showNewPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                        >
                                            {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className={labelClass}>
                                        تأكيد كلمة المرور الجديدة
                                    </label>

                                    <div className="relative">
                                        <ShieldCheck
                                            size={19}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0F766E]"
                                        />
                                        <input
                                            ref={confirmPasswordRef}
                                            type={showConfirmPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="أعد إدخال كلمة المرور الجديدة"
                                            autoComplete="new-password"
                                            className={`${inputClass} pr-12 pl-12`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                                            className={eyeButtonClass}
                                            aria-label={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                                        >
                                            {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="rounded-lg border border-[#DAD2C7] bg-[#FAF7F2] p-4">
                                    <p className="text-sm font-bold leading-6 text-[#57534E]">
                                        تغيير كلمة المرور اختياري. اترك جميع الحقول فارغة للاحتفاظ بكلمة المرور الحالية.
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </form>
            </div>
        </div>
    )
}
