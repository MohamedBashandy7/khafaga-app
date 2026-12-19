
import { NavLink } from "react-router-dom"
import {
    LayoutDashboard,
    Tags,
    Receipt,
    Search,
    Users,
    Monitor,
    Building2,
    Wrench,
    ClipboardList
} from "lucide-react"

export default function Sidebar() {
    return (
        <aside
            dir="rtl"
            className="fixed left-0 top-0 z-[1000] flex h-full w-[250px] flex-col overflow-hidden border-l border-[#DAD2C7] bg-[#FAF7F2] shadow-[2px_0_12px_rgba(0,0,0,0.06)]"
            style={{ fontFamily: "Cairo, Tahoma, sans-serif" }}
        >
            <div className="flex h-[75px] shrink-0 items-center justify-center border-b border-[#DAD2C7] bg-white px-3">
                <a href="/" className="flex items-center gap-3">
                    <h2 className="text-[20px] font-extrabold leading-none text-[#1C1917]">
                        مركز النور
                    </h2>
                </a>
            </div>

            <ul className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
                <SidebarItem
                    to="/"
                    icon={<LayoutDashboard size={21} />}
                    label="لوحة التحكم"
                    end
                />

                <SidebarItem
                    to="/categories"
                    icon={<Tags size={21} />}
                    label="الأصناف"
                    end
                />

                <SidebarItem
                    to="/invoices/purchase"
                    icon={<Receipt size={21} />}
                    label="فواتير الشراء"
                />

                <SidebarItem
                    to="/categories/stock"
                    icon={<Search size={21} />}
                    label="بحث الأصناف"
                />

                <SidebarItem
                    to="/workers"
                    icon={<Users size={21} />}
                    label="العمال"
                    end
                />

                <SidebarItem
                    to="/devices"
                    icon={<Monitor size={21} />}
                    label="الأجهزة"
                    end
                />

                <SidebarItem
                    to="/maintenance-statuses"
                    icon={<Wrench size={21} />}
                    label="حالات الصيانة"
                    end
                />

                <SidebarItem
                    to="/companies"
                    icon={<Building2 size={21} />}
                    label="الشركات"
                    end
                /> 
                           
                <SidebarItem
                    to="/worker-reports"
                    icon={<ClipboardList size={21} />}
                    label="الأوردرات"
                    end
                />
            </ul>
        </aside>
    )
}

function SidebarItem({
    to,
    icon,
    label,
    badge,
    external,
    end = false
}: {
    to: string
    icon: React.ReactNode
    label: string
    badge?: string
    external?: boolean
    end?: boolean
}) {
    const linkClass = ({ isActive }: { isActive: boolean }) =>
        `flex items-center gap-3 rounded-lg border border-transparent px-4 py-3 text-[15px] font-bold transition-all duration-200 ${
            isActive
                ? "border-[#CDEEE5] bg-[#CDEEE5] text-[#0F766E] shadow-[0_2px_6px_rgba(15,118,110,0.08)]"
                : "text-[#57534E] hover:border-[#DAD2C7] hover:bg-white hover:text-[#0F766E]"
        }`

    return (
        <li>
            {external ? (
                <a
                    href={to}
                    target="_blank"
                    rel="noreferrer"
                    className={linkClass({ isActive: false })}
                >
                    {icon}
                    <span>{label}</span>
                </a>
            ) : (
                <NavLink
                    to={to}
                    end={end}
                    className={linkClass}
                >
                    {icon}
                    <span>{label}</span>
                    {badge && (
                        <span className="mr-auto rounded-md bg-[#F6F3EC] px-2 py-1 text-xs font-bold text-[#0F766E]">
                            {badge}
                        </span>
                    )}
                </NavLink>
            )}
        </li>
    )
}
