
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Lock, User, ShieldCheck, Eye, EyeOff } from "lucide-react"
import AuthLayout from "../../layouts/auth.layout"
import { useInputDirection } from "../../../../Hooks/useInputDirection"
import { useAuth } from "../../Hooks/useAuth"

export default function Login() {
    const usernameRef = useInputDirection()
    const passwordRef = useInputDirection()

    const navigate = useNavigate()
    const { login } = useAuth()

    const [email, setEmail] = useState("")
    const [password, setPassword] = useState("")
    const [showPassword, setShowPassword] = useState(false)
    const [error, setError] = useState("")
    const [emailError, setEmailError] = useState("")
    const [passwordError, setPasswordError] = useState("")
    const [submitting, setSubmitting] = useState(false)

    const handleLogin = async () => {
        if (submitting) return

        setError("")
        setEmailError("")
        setPasswordError("")

        if (!email || !password) {
            setError("من فضلك ادخل اسم المستخدم وكلمة المرور")
            return
        }

        setSubmitting(true)

        try {
            const result = await login(email, password)

            if (!result.success) {
                if (result.fieldErrors) {
                    result.fieldErrors.forEach((fieldError) => {
                        if (fieldError.path === "email") {
                            setEmailError(fieldError.msg)
                        } else if (fieldError.path === "password") {
                            setPasswordError(fieldError.msg)
                        }
                    })
                } else {
                    setError(result.message || "فشل تسجيل الدخول")
                }

                return
            }

            navigate("/", { replace: true })
        } finally {
            setSubmitting(false)
        }
    }

    const inputClass =
        "h-11 w-full rounded-md border border-[#DAD2C7] bg-[#FAF7F2] px-3 text-[15px] font-bold text-[#1C1917] outline-none transition-colors placeholder:font-extrabold placeholder:text-[#57534E] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/10"

    const labelClass =
        "mb-1.5 block text-[14px] font-extrabold text-[#44403C]"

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
                        تسجيل الدخول إلى حسابك
                    </p>
                </div>

                <div className="space-y-3.5">
                    <div>
                        <label className={labelClass}>
                            البريد الإلكتروني
                        </label>

                        <div className="relative">
                            <User
                                size={19}
                                strokeWidth={2}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#57534E]"
                            />

                            <input
                                ref={usernameRef}
                                type="text"
                                value={email}
                                onChange={(event) => {
                                    setEmail(event.target.value)
                                    setEmailError("")
                                }}
                                onKeyDown={(event) => event.key === "Enter" && handleLogin()}
                                placeholder="أدخل البريد الإلكتروني"
                                className={`${inputClass} pr-11`}
                            />

                            {emailError && (
                                <p className="mt-1 text-[12px] font-bold text-red-600">
                                    {emailError}
                                </p>
                            )}
                        </div>
                    </div>

                    <div>
                        <label className={labelClass}>
                            كلمة المرور
                        </label>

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
                                onChange={(event) => {
                                    setPassword(event.target.value)
                                    setPasswordError("")
                                }}
                                onKeyDown={(event) => event.key === "Enter" && handleLogin()}
                                placeholder="أدخل كلمة المرور"
                                className={`${inputClass} pr-11 pl-11`}
                            />

                            <button
                                type="button"
                                onClick={() => setShowPassword((previous) => !previous)}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78716C] transition-colors hover:text-[#0F766E]"
                                aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                            >
                                {showPassword ? (
                                    <Eye size={19} />
                                ) : (
                                    <EyeOff size={19} />
                                )}
                            </button>

                            {passwordError && (
                                <p className="mt-1 text-[12px] font-bold text-red-600">
                                    {passwordError}
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {error && (
                    <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-bold text-red-700">
                        {error}
                    </div>
                )}

                <div className="mt-4 flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-2 text-[13px] font-bold text-[#57534E]">
                        <input
                            type="checkbox"
                            className="h-4 w-4 cursor-pointer accent-[#0F766E]"
                        />
                        تذكرني
                    </label>

                    <button
                        type="button"
                        className="text-[13px] font-bold text-[#0F766E] transition-colors hover:text-[#115E59]"
                    >
                        إعادة تعيين كلمة المرور
                    </button>
                </div>

                <button
                    type="button"
                    onClick={handleLogin}
                    disabled={submitting}
                    className="mt-5 flex h-11 w-full items-center justify-center rounded-md bg-[#0F766E] text-[15px] font-extrabold text-white transition-colors duration-150 hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {submitting ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
                </button>
            </div>
        </AuthLayout>
    )
}
