
import { useState, useRef, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"

interface SearchableDropdownProps {
    options: { _id: string; name: string }[]
    value: string
    onChange: (value: string) => void
    placeholder?: string
    error?: string
    disabled?: boolean
    autoFocus?: boolean
}

export function SearchableDropdown({
    options,
    value,
    onChange,
    placeholder = "اختر...",
    error,
    disabled,
    autoFocus = false
}: SearchableDropdownProps) {
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState("")
    const [highlightedIndex, setHighlightedIndex] = useState(0)
    const [position, setPosition] = useState({
        top: 0,
        left: 0,
        width: 0,
        maxHeight: 135
    })

    const containerRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const searchRef = useRef<HTMLInputElement>(null)
    const optionRefs = useRef<(HTMLLIElement | null)[]>([])

    const selectedOption = options.find(opt => opt._id === value)

    const filteredOptions = options.filter(opt =>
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

    const closeDropdown = useCallback(() => {
        setIsOpen(false)
        setSearch("")
        setHighlightedIndex(0)
    }, [])

    const selectOption = useCallback((index: number, focusButton = false) => {
        const option = filteredOptions[index]

        if (!option) return

        onChange(option._id)
        closeDropdown()

        if (focusButton) {
            requestAnimationFrame(() => {
                buttonRef.current?.focus()
            })
        }
    }, [filteredOptions, onChange, closeDropdown])

    useEffect(() => {
        if (!autoFocus) return

        const frame = requestAnimationFrame(() => {
            setIsOpen(true)
        })

        return () => cancelAnimationFrame(frame)
    }, [autoFocus])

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
        if (!isOpen) return

        setHighlightedIndex(0)
        optionRefs.current = []

        requestAnimationFrame(() => {
            searchRef.current?.focus()
        })
    }, [isOpen, search])

    useEffect(() => {
        optionRefs.current[highlightedIndex]?.scrollIntoView({
            block: "nearest"
        })
    }, [highlightedIndex])

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            const target = e.target as Node

            if (
                containerRef.current?.contains(target) ||
                dropdownRef.current?.contains(target)
            ) {
                return
            }

            closeDropdown()
        }

        document.addEventListener("mousedown", handleClickOutside)

        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [closeDropdown])

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "ArrowDown") {
            e.preventDefault()

            if (filteredOptions.length === 0) return

            setHighlightedIndex(prev =>
                Math.min(prev + 1, filteredOptions.length - 1)
            )
        }

        if (e.key === "ArrowUp") {
            e.preventDefault()

            if (filteredOptions.length === 0) return

            setHighlightedIndex(prev => Math.max(prev - 1, 0))
        }

        if (e.key === "Enter") {
            e.preventDefault()
            e.stopPropagation()
            selectOption(highlightedIndex, true)
        }

        if (e.key === "Escape") {
            e.preventDefault()
            closeDropdown()
            buttonRef.current?.focus()
        }
    }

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
                        closeDropdown()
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
                            ref={searchRef}
                            type="text"
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value)
                                setHighlightedIndex(0)
                            }}
                            onKeyDown={handleSearchKeyDown}
                            placeholder="ابحث هنا..."
                            className="w-full rounded-lg border border-[#DAD2C7] bg-white px-3 py-2.5 text-right text-sm font-bold text-[#1C1917] placeholder:text-[#78716C] outline-none transition focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                        />
                    </div>

                    <ul
                        className="custom-scrollbar overflow-y-auto"
                        style={{ maxHeight: position.maxHeight }}
                    >
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((opt, index) => (
                                <li
                                    key={opt._id}
                                    ref={element => {
                                        optionRefs.current[index] = element
                                    }}
                                    onMouseEnter={() => setHighlightedIndex(index)}
                                    onClick={() => selectOption(index, true)}
                                    className={`cursor-pointer border-b border-[#F0EBE3] px-4 py-3 text-right text-sm font-bold transition-colors last:border-b-0 ${
                                        highlightedIndex === index
                                            ? "bg-[#CDEEE5] text-[#0F766E]"
                                            : "text-[#57534E] hover:bg-[#F6F3EC]"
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
