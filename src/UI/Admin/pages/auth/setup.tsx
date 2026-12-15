
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Lock, Mail, User, ShieldCheck, Eye, EyeOff } from "lucide-react"
import AuthLayout from "../../layouts/auth.layout"
import { useAuth } from "../../Hooks/useAuth"
import { useInputDirection } from "../../../../Hooks/useInputDirection"

export default function Setup() {
    const navigate = useNavigate()
    const { setupAdmin } = useAuth()

    const nameRef = useInputDirection()
    const emailRef = useInputDirection()
    const passwordRef = useInputDirection()
    const confirmPasswordRef = useInputDirection()

    const [name, setName] = useState("")
    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [error, setError] = useState("")
    const [submitting, setSubmitting] = useState(false)

    const handleSetup = async () => {
        if (submitting) return

        setError("")

        if (!name.trim() || !email.trim() || !password || !confirmPassword) {
            setError("من فضلك أدخل جميع البيانات")
            return
        }

        if (password.length < 8) {
            setError("كلمة المرور يجب ألا تقل عن 8 أحرف")
            return
        }

        if (password !== confirmPassword) {
            setError("كلمتا المرور غير متطابقتين")
            return
        }

        setSubmitting(true)

        try {
            const result = await setupAdmin({
                name,
                email,
                password
            })

            if (!result.success) {
                setError(result.message || "فشل إنشاء الحساب")
                return
            }

            navigate("/login", { replace: true })
        } catch (error) {
            console.error("Setup Admin Error:", error)
            setError(error instanceof Error ? error.message : String(error))
        } finally {
            setSubmitting(false)
        }
    }

    const inputClass = "h-11 w-full rounded-md border border-[#DAD2C7] bg-[#FAF7F2] px-3 text-[15px] font-bold text-[#1C1917] outline-none transition-colors placeholder:font-extrabold placeholder:text-[#57534E] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/10"

    const labelClass = "mb-1.5 block text-[14px] font-extrabold text-[#44403C]"

    return (
        <AuthLayout>
            <div className="w-full" dir="rtl">
                <div className="mb-5 text-center">
                    <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#CDEEE5] text-[#0F766E]">
                        <ShieldCheck size={27} strokeWidth={2} />
                    </div>

                    <h1 className="mb-1 text-[26px] font-extrabold leading-tight text-[#1C1917]">
                        مركز النور
                    </h1>

                    <p className="text-[14px] font-bold text-[#57534E]">
                        إنشاء حساب المدير الرئيسي
                    </p>
                </div>

                <div className="space-y-3.5">
                    <div>
                        <label className={labelClass}>الاسم</label>

                        <div className="relative">
                            <User
                                size={19}
                                strokeWidth={2}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />

                            <input
                                ref={nameRef}
                                type="text"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                placeholder="أدخل اسم المدير"
                                className={`${inputClass} pr-11`}
                            />
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>البريد الإلكتروني</label>

                        <div className="relative">
                            <Mail
                                size={19}
                                strokeWidth={2}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />

                            <input
                                ref={emailRef}
                                type="email"
                                value={email}
                                onChange={(event) => setEmail(event.target.value)}
                                placeholder="example@email.com"
                                className={`${inputClass} pr-11`}
                            />
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>كلمة المرور</label>

                        <div className="relative">
                            <Lock
                                size={19}
                                strokeWidth={2}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />

                            <input
                                ref={passwordRef}
                                type={showPassword ? "text" : "password"}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="8 أحرف على الأقل"
                                className={`${inputClass} pr-11 pl-11`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword((previous) => !previous)}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78716C] transition-colors hover:text-[#0F766E]"
                                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                            >
                                {showPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>تأكيد كلمة المرور</label>

                        <div className="relative">
                            <Lock
                                size={19}
                                strokeWidth={2}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />

                            <input
                                ref={confirmPasswordRef}
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(event) => setConfirmPassword(event.target.value)}
                                placeholder="أعد إدخال كلمة المرور"
                                className={`${inputClass} pr-11 pl-11`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((previous) => !previous)}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78716C] transition-colors hover:text-[#0F766E]"
                                aria-label={showConfirmPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                            >
                                {showConfirmPassword ? <Eye size={19} /> : <EyeOff size={19} />}
                            </button>
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-red-700">
                        {error}
                    </div>
                )}

                <button
                    type="button"
                    onClick={handleSetup}
                    disabled={submitting}
                    className="mt-4 flex h-11 w-full items-center justify-center rounded-md bg-[#0F766E] text-[15px] font-extrabold text-white transition-colors duration-150 hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? "جاري إنشاء الحساب..." : "إنشاء حساب المدير"}
                </button>
            </div>
        </AuthLayout>
    )
}
