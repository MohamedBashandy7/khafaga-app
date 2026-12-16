
import { useState, useRef, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"

interface SearchableDropdownProps {
    options: { _id: string; name: string }[]
    value: string
    onChange: (value: string) => void
    placeholder?: string
    error?: string
    disabled?: boolean
}

export function SearchableDropdown({
    options,
    value,
    onChange,
    placeholder = "اختر...",
    error,
    disabled
}: SearchableDropdownProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState("")
    const [position, setPosition] = useState({
        top: 0,
        left: 0,
        width: 0,
        maxHeight: 135
    })

    const containerRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)

    const selectedOption = options.find((opt) => opt._id === value)

    const filteredOptions = options.filter((opt) =>
        opt.name.toLowerCase().includes(search.toLowerCase())
    )

    const updatePosition = useCallback(() => {
        if (!buttonRef.current) return

        const rect = buttonRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        const spaceAbove = rect.top
        const dropdownHeight = 190

        const showAbove = spaceBelow < dropdownHeight && spaceAbove > spaceBelow

        setPosition({
            top: showAbove
                ? Math.max(8, rect.top - dropdownHeight - 8)
                : rect.bottom + 8,
            left: rect.left,
            width: rect.width,
            maxHeight: Math.max(
                90,
                Math.min(135, (showAbove ? spaceAbove : spaceBelow) - 55)
            )
        })
    }, [])

    useEffect(() => {
        if (!isOpen) return

        updatePosition()

        const handleScroll = () => updatePosition()
        const handleResize = () => updatePosition()

        window.addEventListener("scroll", handleScroll, true)
        window.addEventListener("resize", handleResize)

        return () => {
            window.removeEventListener("scroll", handleScroll, true)
            window.removeEventListener("resize", handleResize)
        }
    }, [isOpen, updatePosition])

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            const target = e.target as Node

            if (
                containerRef.current?.contains(target) ||
                dropdownRef.current?.contains(target)
            ) {
                return
            }

            setIsOpen(false)
            setSearch("")
        }

        document.addEventListener("mousedown", handleClickOutside)

        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    return (
        <div ref={containerRef} className="relative w-full" dir="rtl">
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: #F6F3EC;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: #C8BFB2;
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #A89D8E;
                }
            `}</style>

            <button
                ref={buttonRef}
                type="button"
                disabled={disabled}
                onClick={() => {
                    if (!isOpen) {
                        setIsOpen(true)
                    } else {
                        setIsOpen(false)
                        setSearch("")
                    }
                }}
                className={`w-full min-h-[46px] rounded-lg border bg-[#FAF7F2] px-4 py-3 text-right text-base font-bold text-[#1C1917] outline-none transition-all duration-200 flex items-center justify-between gap-3 hover:border-[#B8ADA0] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 ${
                    error ? "border-red-500 ring-2 ring-red-500/10" : "border-[#DAD2C7]"
                } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            >
                <span className={`truncate ${selectedOption ? "text-[#1C1917]" : "text-[#78716C]"}`}>
                    {selectedOption ? selectedOption.name : placeholder}
                </span>

                <svg
                    className={`w-5 h-5 shrink-0 text-[#57534E] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M19 9l-7 7-7-7"
                    />
                </svg>
            </button>

            {isOpen && createPortal(
                <div
                    ref={dropdownRef}
                    dir="rtl"
                    style={{
                        position: "fixed",
                        top: position.top,
                        left: position.left,
                        width: position.width,
                        zIndex: 99999
                    }}
                    className="overflow-hidden rounded-lg border border-[#DAD2C7] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
                >
                    <div className="border-b border-[#E7E0D6] bg-[#F6F3EC] p-3">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="ابحث هنا..."
                            className="w-full rounded-lg border border-[#DAD2C7] bg-white px-3 py-2.5 text-right text-sm font-bold text-[#1C1917] placeholder:text-[#78716C] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                            autoFocus
                        />
                    </div>

                    <ul
                        className="custom-scrollbar overflow-y-auto"
                        style={{ maxHeight: position.maxHeight }}
                    >
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt) => (
                                <li
                                    key={opt._id}
                                    onClick={() => {
                                        onChange(opt._id)
                                        setIsOpen(false)
                                        setSearch("")
                                    }}
                                    className={`cursor-pointer border-b border-[#F0EBE3] px-4 py-3 text-right text-sm font-bold transition-colors last:border-b-0 hover:bg-[#F6F3EC] ${
                                        opt._id === value
                                            ? "bg-[#CDEEE5] text-[#0F766E]"
                                            : "text-[#57534E]"
                                    }`}
                                >
                                    {opt.name}
                                </li>
                            ))
                        ) : (
                            <li className="px-4 py-4 text-center text-sm font-bold text-[#78716C]">
                                لا توجد نتائج
                            </li>
                        )}
                    </ul>
                </div>,
                document.body
            )}

            {error && (
                <p className="mt-2 text-sm font-bold text-red-600">
                    {error}
                </p>
            )}
        </div>
    )
}
