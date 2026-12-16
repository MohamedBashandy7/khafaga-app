
import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
    Menu,
    User,
    LogOut,
    UserRoundPen
} from "lucide-react"
import { useAuth } from "../Hooks/useAuth"
import { customConfirm } from "../../../services/sweetAlert"

interface HeaderProps {
    toggleSidebar: () => void
}

type CurrentUser = {
    id: string
    name: string
    email: string
    role: string
}

export default function Header({ toggleSidebar }: HeaderProps) {
    const [showUserMenu, setShowUserMenu] = useState(false)
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)
    const userMenuRef = useRef<HTMLDivElement>(null)
    const { logout } = useAuth()
    const navigate = useNavigate()

    useEffect(() => {
        let mounted = true

        const loadCurrentUser = async () => {
            try {
                const user = await window.electron.auth.getCurrentUser()

                if (mounted) {
                    setCurrentUser(user)
                }
            } catch {
                if (mounted) {
                    setCurrentUser(null)
                }
            }
        }

        const handleProfileUpdated = () => {
            loadCurrentUser()
        }

        loadCurrentUser()

        window.addEventListener("profile-updated", handleProfileUpdated)

        return () => {
            mounted = false
            window.removeEventListener("profile-updated", handleProfileUpdated)
        }
    }, [])

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                userMenuRef.current &&
                !userMenuRef.current.contains(event.target as Node)
            ) {
                setShowUserMenu(false)
            }
        }

        document.addEventListener("mousedown", handleClickOutside)

        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    const handleLogout = async () => {
        setShowUserMenu(false)

        const confirmed = await customConfirm(
            "تسجيل الخروج",
            "هل أنت متأكد أنك تريد تسجيل الخروج؟",
            "نعم، تسجيل الخروج",
            "إلغاء"
        )

        if (!confirmed) return

        await logout()
        navigate("/login", { replace: true })
    }

    const handleEditProfile = () => {
        setShowUserMenu(false)
        navigate("/profile")
    }

    return (
        <nav
            className="flex h-full w-full flex-row flex-nowrap items-center justify-between border-b border-[#DAD2C7] bg-white px-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="flex items-center gap-4">
                <div className="relative" ref={userMenuRef}>
                    <button
                        onClick={() => setShowUserMenu(!showUserMenu)}
                        className="flex items-center gap-2 transition-opacity hover:opacity-80"
                    >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#CDEEE5] bg-[#CDEEE5]">
                            <User size={20} className="text-[#0F766E]" />
                        </div>
                    </button>

                    {showUserMenu && (
                        <div className="absolute left-0 top-full z-[1000] mt-2 min-w-[220px] rounded-lg border border-[#DAD2C7] bg-white py-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
                            <div className="border-b border-[#DAD2C7] px-4 py-3">
                                <h6 className="font-extrabold text-[#1C1917]">
                                    {currentUser?.name || "جاري تحميل البيانات..."}
                                </h6>
                                <p className="text-sm font-semibold text-[#57534E]">
                                    {currentUser?.email || ""}
                                </p>
                            </div>

                            <button
                                onClick={handleEditProfile}
                                className="flex w-full items-center gap-2 px-4 py-3 text-right font-bold text-[#0F766E] transition-colors hover:bg-[#F6F3EC]"
                            >
                                <UserRoundPen size={17} />
                                تعديل بيانات المدير
                            </button>

                            <div className="mx-3 border-t border-[#DAD2C7]" />

                            <button
                                onClick={handleLogout}
                                className="flex w-full items-center gap-2 px-4 py-3 text-right font-bold text-red-600 transition-colors hover:bg-[#FAF7F2]"
                            >
                                <LogOut size={16} />
                                تسجيل الخروج
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-4">
                <button
                    onClick={toggleSidebar}
                    className="flex items-center justify-center rounded-lg p-2 text-[#57534E] transition-colors hover:bg-[#F6F3EC] hover:text-[#0F766E]"
                >
                    <Menu size={22} />
                </button>
            </div>
        </nav>
    )
}
